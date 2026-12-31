/* CALC200 — utilitário das figuras 3D (Plotly), com a mesma estrutura do calc300-3d.js. Carregar depois do Plotly e
   antes do <script> da página.

   Uso, na página:
       CALC200_3D.montar('p3d-6-2-3', function (cor) {
           return [CALC200_3D.superficie(rs, ts, ponto, cor.guia, 0.35), CALC200_3D.curva(pontos, cor.forte, 4)];
       }, { alcance: [2.6, 2.6, 5.5], camera: { x: 1.2, y: 0.8, z: 0.6 } });

   montar(id, tracos, opcoes): desenha no div.plot3d de id dado. "tracos" recebe as cores do tema e devolve os traços
       do Plotly; é chamada de novo quando o tema muda. Só depois que o Plotly desenha é que o SVG equivalente da mesma
       <figure> é escondido; sem Plotly ou sem WebGL, o SVG continua visível e o div some.
   passos(a, b, n): n + 1 valores igualmente espaçados, de a até b.
   curva(pontos, cor, largura): linha por uma lista de pontos [x, y, z].
   superficie(us, vs, ponto, cor, opacidade): superfície (u, v) -> [x, y, z], de cor única. Para o gráfico de f em
       coordenadas cartesianas, ponto = function (x, y) { return [x, y, f(x, y)]; }.
   opcoes: alcance = semieixo do desenho (os eixos vão de −alcance a alcance), um número ou [ax, ay, az]; com valores
       diferentes, as escalas dos eixos são diferentes, e a legenda deve avisar; camera = posição do observador;
       centro = ponto para onde a câmera aponta, com o cubo do desenho de lado 1; eixos = false tira os eixos. */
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

    function passos(a, b, n) {
        var s = [];
        for (var k = 0; k <= n; k++) s.push(a + (b - a) * k / n);
        return s;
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

    function superficie(us, vs, ponto, cor, opacidade) {
        var c = [0, 1, 2].map(function (i) {
            return us.map(function (u) { return vs.map(function (v) { return ponto(u, v)[i]; }); });
        });
        return {
            type: 'surface', x: c[0], y: c[1], z: c[2], showscale: false, hoverinfo: 'skip', opacity: opacidade,
            colorscale: [[0, cor], [1, cor]],
            contours: { x: { highlight: false }, y: { highlight: false }, z: { highlight: false } },
            lighting: { ambient: 0.75, diffuse: 0.4, specular: 0 }
        };
    }

    function alcances(op) {
        var a = op.alcance || 2;
        return Array.isArray(a) ? a : [a, a, a];
    }

    /* Eixos x, y, z cruzados na origem, com o nome no lado positivo. */
    function eixos(a, cor) {
        var t = [0, 1, 2].map(function (i) {
            var p = [0, 0, 0], q = [0, 0, 0];
            p[i] = -a[i];
            q[i] = a[i];
            return curva([p, q], cor, 2);
        });
        t.push({ type: 'scatter3d', mode: 'text', hoverinfo: 'skip', showlegend: false, text: ['x', 'y', 'z'],
            x: [1.07 * a[0], 0, 0], y: [0, 1.07 * a[1], 0], z: [0, 0, 1.07 * a[2]], textfont: { color: cor, size: 14 } });
        return t;
    }

    function leiaute(cor, op) {
        var e = alcances(op).map(function (a) { return { visible: false, range: [-1.1 * a, 1.1 * a], showspikes: false }; });
        return {
            paper_bgcolor: 'rgba(0, 0, 0, 0)', margin: { l: 0, r: 0, t: 0, b: 0 }, showlegend: false,
            font: { family: 'Inter, sans-serif', size: 12, color: cor.guia },
            scene: {
                xaxis: e[0], yaxis: e[1], zaxis: e[2], aspectmode: 'cube',
                camera: { eye: op.camera || { x: 1.25, y: 0.75, z: 0.5 }, center: op.centro || { x: 0, y: 0, z: 0 } }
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
            var base = op.eixos === false ? [] : eixos(alcances(op), cor.guia);
            return Plotly.react(div, base.concat(tracos(cor)), leiaute(cor, op),
                { responsive: true, displayModeBar: false, scrollZoom: false });
        };
        desenhar().then(function () {
            if (svg) svg.style.display = 'none';
            new MutationObserver(desenhar).observe(document.documentElement,
                { attributes: true, attributeFilter: ['data-theme'] });
        }).catch(function () { div.style.display = 'none'; });
    }

    window.CALC200_3D = { montar: montar, passos: passos, curva: curva, superficie: superficie, cores: cores };
})();
