/* CALC300 — utilitário das figuras 3D (Plotly). Carregar depois do Plotly e antes do <script> da página.

   Uso, na página:
       CALC300_3D.montar('p3d-1-2-4', function (cor) {
           return [CALC300_3D.curva(pontos, cor.guia), ...CALC300_3D.setas(lista, cor.forte)];
       }, { alcance: 2.2, camera: { x: 1.25, y: 0.75, z: 0.5 } });

   montar(id, tracos, opcoes): desenha no div.plot3d de id dado. "tracos" recebe as cores do tema e devolve os traços
       do Plotly; é chamada de novo quando o tema muda. Só depois que o Plotly desenha é que o SVG equivalente da mesma
       <figure> é escondido; sem Plotly ou sem WebGL, o SVG continua visível e o div some.
   curva(pontos, cor, largura): linha por uma lista de pontos [x, y, z].
   setas(lista, cor, cabeca): vetores [[ponto], [vetor]] como hastes e pontas em cone (cabeca = comprimento
       da ponta, na escala do gráfico).
   opcoes: alcance = semieixo do desenho (os eixos vão de −alcance a alcance); camera = posição do observador;
       centro = ponto para onde a câmera aponta, com o cubo do desenho de lado 1. */
(function () {
    'use strict';

    function cores() {
        var css = getComputedStyle(document.documentElement);
        var ler = function (nome, reserva) { return css.getPropertyValue(nome).trim() || reserva; };
        return { forte: ler('--text-primary', '#f8fafc'), guia: ler('--text-secondary', '#a1a1aa') };
    }

    function temWebGL() {
        try {
            var c = document.createElement('canvas');
            return !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
        } catch (e) {
            return false;
        }
    }

    function curva(pontos, cor, largura) {
        return {
            type: 'scatter3d', mode: 'lines', hoverinfo: 'skip', showlegend: false,
            x: pontos.map(function (p) { return p[0]; }),
            y: pontos.map(function (p) { return p[1]; }),
            z: pontos.map(function (p) { return p[2]; }),
            line: { color: cor, width: largura || 2 }
        };
    }

    function setas(lista, cor, cabeca) {
        var tam = cabeca || 0.16, lados = 12;
        var hx = [], hy = [], hz = [];
        var m = { x: [], y: [], z: [], i: [], j: [], k: [] };
        lista.forEach(function (s) {
            var p = s[0], v = s[1];
            var n = Math.hypot(v[0], v[1], v[2]);
            var d = v.map(function (t) { return t / n; });
            var q = p.map(function (t, i) { return t + v[i]; });                  // vértice do cone: extremidade da seta
            var c = q.map(function (t, i) { return t - tam * d[i]; });            // centro da base do cone
            hx.push(p[0], c[0], null); hy.push(p[1], c[1], null); hz.push(p[2], c[2], null);
            // a e b: vetores unitários perpendiculares a d e entre si
            var e = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
            var a = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
            var na = Math.hypot(a[0], a[1], a[2]);
            a = a.map(function (t) { return t / na; });
            var b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
            var base = m.x.length;                                                // vértice, centro da base e a borda
            [q, c].forEach(function (o) { m.x.push(o[0]); m.y.push(o[1]); m.z.push(o[2]); });
            for (var k = 0; k < lados; k++) {
                var co = 0.38 * tam * Math.cos(2 * Math.PI * k / lados), se = 0.38 * tam * Math.sin(2 * Math.PI * k / lados);
                m.x.push(c[0] + co * a[0] + se * b[0]);
                m.y.push(c[1] + co * a[1] + se * b[1]);
                m.z.push(c[2] + co * a[2] + se * b[2]);
                var u = base + 2 + k, w = base + 2 + (k + 1) % lados;
                m.i.push(base, base + 1); m.j.push(u, w); m.k.push(w, u);
            }
        });
        return [
            { type: 'scatter3d', mode: 'lines', hoverinfo: 'skip', showlegend: false,
              x: hx, y: hy, z: hz, line: { color: cor, width: 4 } },
            { type: 'mesh3d', hoverinfo: 'skip', color: cor, flatshading: true,
              x: m.x, y: m.y, z: m.z, i: m.i, j: m.j, k: m.k,
              lighting: { ambient: 0.8, diffuse: 0.3, specular: 0 } }
        ];
    }

    /* Eixos x, y, z cruzados na origem, de −a até a, com a ponta e o nome no lado positivo. */
    function eixos(a, cor) {
        var t = [];
        [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function (e) {
            t.push(curva([e.map(function (c) { return -a * c; }), e.map(function (c) { return a * c; })], cor, 2));
        });
        t.push({ type: 'scatter3d', mode: 'text', hoverinfo: 'skip', showlegend: false, text: ['x', 'y', 'z'],
            x: [1.07 * a, 0, 0], y: [0, 1.07 * a, 0], z: [0, 0, 1.07 * a], textfont: { color: cor, size: 14 } });
        return t;
    }

    function leiaute(cor, op) {
        var a = 1.1 * (op.alcance || 2);
        var eixo = { visible: false, range: [-a, a], showspikes: false };
        return {
            paper_bgcolor: 'rgba(0, 0, 0, 0)', margin: { l: 0, r: 0, t: 0, b: 0 }, showlegend: false,
            font: { family: 'Inter, sans-serif', size: 12, color: cor.guia },
            scene: {
                xaxis: eixo, yaxis: eixo, zaxis: eixo, aspectmode: 'cube',
                camera: { eye: op.camera || { x: 1.25, y: 0.75, z: 0.5 }, center: op.centro || { x: 0, y: 0, z: 0.1 } }
            },
            uirevision: 'fixo'     // o ângulo escolhido pelo leitor se mantém na troca de tema
        };
    }

    function montar(id, tracos, opcoes) {
        var div = document.getElementById(id);
        if (!div) return;
        var svg = div.closest('figure').querySelector('svg');
        if (typeof Plotly === 'undefined' || !temWebGL()) {
            div.style.display = 'none';
            return;
        }
        var op = opcoes || {};
        var desenhar = function () {
            var cor = cores();
            return Plotly.react(div, eixos(op.alcance || 2, cor.guia).concat(tracos(cor)), leiaute(cor, op),
                { responsive: true, displayModeBar: false, scrollZoom: false });
        };
        desenhar().then(function () {
            if (svg) svg.style.display = 'none';
            new MutationObserver(desenhar).observe(document.documentElement,
                { attributes: true, attributeFilter: ['data-theme'] });
        }).catch(function () { div.style.display = 'none'; });
    }

    window.CALC300_3D = { montar: montar, curva: curva, setas: setas, cores: cores };
})();
