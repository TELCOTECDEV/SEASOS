import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:mobile_seasos/globals.dart' as globals;
import 'package:socket_io_client/socket_io_client.dart' as io;

class OwnerPositionPayload {
  final double latitude;
  final double longitude;
  final double? accuracy;
  final double? speed;
  final String source;

  const OwnerPositionPayload({
    required this.latitude,
    required this.longitude,
    this.accuracy,
    this.speed,
    this.source = 'mobile_seasos',
  });
}

typedef OwnerPositionResolver =
    Future<OwnerPositionPayload?> Function(String? note);
typedef OwnerBoatStatusListener =
    Future<void> Function(OwnerBoatStatusEvent event);

class OwnerBoatStatusEvent {
  final String? notificationId;
  final String? boatId;
  final String? boatName;
  final String? serialNumber;
  final bool isActive;
  final String? note;
  final DateTime? changedAt;

  const OwnerBoatStatusEvent({
    this.notificationId,
    this.boatId,
    this.boatName,
    this.serialNumber,
    required this.isActive,
    this.note,
    this.changedAt,
  });

  factory OwnerBoatStatusEvent.fromSocket(Map<String, dynamic> json) {
    final dynamic activeRaw = json['isActive'];
    final bool parsedActive =
        activeRaw == true ||
        (activeRaw is String && activeRaw.toLowerCase() == 'true') ||
        (activeRaw is num && activeRaw != 0);

    final changedAtRaw = json['changedAt']?.toString();
    return OwnerBoatStatusEvent(
      notificationId: json['notificationId']?.toString(),
      boatId: json['boatId']?.toString(),
      boatName: json['boatName']?.toString(),
      serialNumber: json['serialNumber']?.toString(),
      isActive: parsedActive,
      note: json['note']?.toString(),
      changedAt: changedAtRaw != null ? DateTime.tryParse(changedAtRaw) : null,
    );
  }
}

class OwnerPositionRequestService {
  final http.Client _client;

  OwnerPositionRequestService({http.Client? client})
    : _client = client ?? http.Client();

  io.Socket? _socket;
  Timer? _pollTimer;
  String? _token;
  OwnerPositionResolver? _resolver;
  OwnerBoatStatusListener? _boatStatusListener;
  bool _isProcessing = false;
  final Set<String> _inFlightRequestIds = <String>{};

  Map<String, String> _headers(String token) => {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer $token',
  };

  Future<void> start({
    required String token,
    required OwnerPositionResolver resolver,
    OwnerBoatStatusListener? onBoatStatusChanged,
    Duration pollInterval = const Duration(seconds: 45),
  }) async {
    if (_token == token && _resolver != null) return;
    stop();

    _token = token;
    _resolver = resolver;
    _boatStatusListener = onBoatStatusChanged;

    await _processPendingRequests();
    _connectSocket();
    _pollTimer = Timer.periodic(pollInterval, (_) {
      _processPendingRequests();
    });
  }

  void stop() {
    _pollTimer?.cancel();
    _pollTimer = null;
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
    _token = null;
    _resolver = null;
    _boatStatusListener = null;
    _isProcessing = false;
    _inFlightRequestIds.clear();
  }

  Future<void> _processPendingRequests() async {
    if (_isProcessing || _token == null || _resolver == null) return;
    _isProcessing = true;
    try {
      final pending = await _fetchPendingRequests(_token!);
      for (final request in pending) {
        final requestId = request['_id']?.toString();
        final note = _extractRequestNote(request);
        await _submitPositionForRequest(requestId: requestId, note: note);
      }
    } catch (e) {
      debugPrint('[OwnerPositionRequestService] Pending processing error: $e');
    } finally {
      _isProcessing = false;
    }
  }

  Future<List<Map<String, dynamic>>> _fetchPendingRequests(String token) async {
    final uri = Uri.parse(
      '${globals.url}/api/users/me/owner-position-requests/pending',
    );
    final response = await _client.get(uri, headers: _headers(token));
    if (response.statusCode != 200) {
      throw Exception('Pending requests error (${response.statusCode})');
    }

    final body = response.body.isNotEmpty ? jsonDecode(response.body) : {};
    final raw = body is Map<String, dynamic> ? body['requests'] : null;
    if (raw is! List) return [];

    return raw
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }

  String? _extractRequestNote(Map<String, dynamic> request) {
    final payload = request['payload'];
    if (payload is Map) {
      final note = payload['note'];
      if (note != null) return note.toString();
    }
    return null;
  }

  void _connectSocket() {
    final token = _token;
    if (token == null) return;

    final socket = io.io(globals.url, <String, dynamic>{
      'transports': ['websocket'],
      'autoConnect': false,
      'reconnection': true,
      'auth': {'token': token},
      'extraHeaders': {'Authorization': 'Bearer $token'},
    });

    socket.onConnect((_) {
      debugPrint('[OwnerPositionRequestService] Socket connected');
    });

    socket.onConnectError((error) {
      debugPrint('[OwnerPositionRequestService] Socket connect_error: $error');
    });

    socket.on('OWNER_POSITION_REQUESTED', (data) async {
      final map = data is Map
          ? Map<String, dynamic>.from(data)
          : <String, dynamic>{};
      await _submitPositionForRequest(
        requestId: map['requestId']?.toString(),
        note: map['note']?.toString(),
      );
    });

    socket.on('OWNER_BOAT_STATUS_CHANGED', (data) async {
      final map = data is Map
          ? Map<String, dynamic>.from(data)
          : <String, dynamic>{};
      final listener = _boatStatusListener;
      if (listener == null) return;
      try {
        await listener(OwnerBoatStatusEvent.fromSocket(map));
      } catch (e) {
        debugPrint(
          '[OwnerPositionRequestService] Boat status listener error: $e',
        );
      }
    });

    socket.connect();
    _socket = socket;
  }

  Future<void> _submitPositionForRequest({
    String? requestId,
    String? note,
  }) async {
    final token = _token;
    final resolver = _resolver;
    if (token == null || resolver == null) return;

    final requestKey = requestId?.trim();
    if (requestKey != null && requestKey.isNotEmpty) {
      if (_inFlightRequestIds.contains(requestKey)) return;
      _inFlightRequestIds.add(requestKey);
    }

    try {
      final payload = await resolver(note);
      if (payload == null) {
        debugPrint(
          '[OwnerPositionRequestService] Position skipped (permission/service unavailable)',
        );
        return;
      }

      final uri = Uri.parse(
        '${globals.url}/api/users/me/owner-position-response',
      );
      final response = await _client.post(
        uri,
        headers: _headers(token),
        body: jsonEncode({
          if (requestId != null && requestId.isNotEmpty) 'requestId': requestId,
          'latitude': payload.latitude,
          'longitude': payload.longitude,
          if (payload.accuracy != null) 'accuracy': payload.accuracy,
          if (payload.speed != null) 'speed': payload.speed,
          'source': payload.source,
        }),
      );

      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw Exception(
          'Owner position response failed (${response.statusCode})',
        );
      }
    } finally {
      if (requestKey != null && requestKey.isNotEmpty) {
        _inFlightRequestIds.remove(requestKey);
      }
    }
  }
}
