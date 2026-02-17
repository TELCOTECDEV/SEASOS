// src/plugins/leaflet-heat-patched.js
export function simpleheat(canvas) {
    canvas = typeof canvas === 'string' ? document.getElementById(canvas) : canvas;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let max = 1;
    let dataPoints = [];
    let circle = null;
    let grad = null;

    const api = {
        defaultRadius: 25,
        defaultGradient: { 0.4:"blue", 0.6:"cyan", 0.7:"lime", 0.8:"yellow", 1:"red" },

        data(d) { dataPoints = d; return this; },
        max(m) { max = m; return this; },
        add(d) { dataPoints.push(d); return this; },
        clear() { dataPoints = []; return this; },

        radius(r, blur = 15) {
            circle = document.createElement("canvas");
            const cctx = circle.getContext("2d");
            const outer = r + blur;
            circle.width = circle.height = 2 * outer;
          cctx.shadowOffsetX = 0;
cctx.shadowOffsetY = 0;
cctx.shadowBlur = blur;
cctx.shadowColor = "black";
cctx.beginPath();
cctx.arc(outer, outer, r, 0, Math.PI * 2, true);
cctx.closePath();
cctx.fill();

            this._r = outer;
            return this;
        },

        gradient(g) {
            const gradCanvas = document.createElement("canvas");
            const gctx = gradCanvas.getContext("2d");
            const lg = gctx.createLinearGradient(0, 0, 0, 256);
            gradCanvas.width = 1;
            gradCanvas.height = 256;
            for (const stop in g) lg.addColorStop(stop, g[stop]);
            gctx.fillStyle = lg;
            gctx.fillRect(0, 0, 1, 256);
            grad = gctx.getImageData(0, 0, 1, 256).data;
            return this;
        },

        draw(opacity = 0.05) {
            if (!circle) this.radius(this.defaultRadius);
            if (!grad) this.gradient(this.defaultGradient);

            const width = canvas.width;
            const height = canvas.height;
            ctx.clearRect(0, 0, width, height);
            for (let i = 0; i < dataPoints.length; i++) {
                const a = dataPoints[i];
                ctx.globalAlpha = Math.max(a[2] / max, opacity);
                ctx.drawImage(circle, a[0] - this._r, a[1] - this._r);
            }

            const imgData = ctx.getImageData(0, 0, width, height);
            const data = imgData.data;
            for (let i = 3; i < data.length; i += 4) {
               const alphaIndex = Math.min(Math.floor(4 * data[i]), grad.length - 4);
               data[i - 3] = grad[alphaIndex];
               data[i - 2] = grad[alphaIndex + 1];
               data[i - 1] = grad[alphaIndex + 2];
            }
            ctx.putImageData(imgData, 0, 0);

            return this;
        }
    };

    return api;
}
