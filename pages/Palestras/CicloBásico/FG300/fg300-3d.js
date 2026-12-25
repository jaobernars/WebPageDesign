/* FG300 — utilitário das figuras 3D (Plotly). Carregar depois do Plotly e antes do <script> da página.
   Adaptado do fg200-3d.js, com vetores, esfera e caixa.

   Uso, na página:
       FG300_3D.montar('p3d-3-1-2', function (cor) {
           return FG300_3D.esfera([0, 0, 0], 1, cor).concat(FG300_3D.setas([[[1, 0, 0], [0.7, 0, 0]]], cor.forte));
       }, { faixa: { x: [-2, 2], y: [-2, 2], z: [-2, 2] }, aspecto: { x: 1, y: 1, z: 1 }, camera: { x: 1, y: -1, z: 0.8 } });

   montar(id, tracos, opcoes): desenha no div.plot3d de id dado. "tracos" recebe as cores do tema e devolve os traços
       do Plotly; é chamada de novo quando o tema muda. Só depois que o Plotly desenha é que o SVG equivalente da mesma
       <figure> é escondido; sem Plotly ou sem WebGL, o SVG continua visível e o div some.
   curva(pontos, cor, largura, traco): linha por uma lista de pontos [x, y, z]; traco (opcional) = 'dash'.
   pontos(lista, cor, tamanho): marcadores em [[x, y, z], ...].
   rotulos(lista, cor): textos [[x, y, z, 'texto'], ...].
   setas(lista, cor, op): vetores [[origem, vetor], ...]; op = { largura, ponta, traco }. Devolve uma lista de traços.
   esfera(centro, raio, cor) e caixa(centro, semiaresta, cor): superfícies translúcidas com algumas linhas de contorno.
       Devolvem uma lista de traços.
   opcoes: faixa = limites dos três eixos; aspecto = proporções da caixa; camera = posição do observador;
       centro = ponto para onde a câmera olha. */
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

    function colunas(lista) {
        return [0, 1, 2].map(function (i) { return lista.map(function (p) { return p[i]; }); });
    }

    function curva(pontos, cor, largura, traco) {
        var c = colunas(pontos);
        return { type: 'scatter3d', mode: 'lines', hoverinfo: 'skip', showlegend: false, connectgaps: false,
            x: c[0], y: c[1], z: c[2], line: { color: cor, width: largura || 2, dash: traco || 'solid' } };
    }

    function pontos(lista, cor, tamanho) {
        var c = colunas(lista);
        return { type: 'scatter3d', mode: 'markers', hoverinfo: 'skip', showlegend: false,
            x: c[0], y: c[1], z: c[2], marker: { color: cor, size: tamanho || 5 } };
    }

    function rotulos(lista, cor) {
        var c = colunas(lista);
        return { type: 'scatter3d', mode: 'text', hoverinfo: 'skip', showlegend: false,
            x: c[0], y: c[1], z: c[2], text: lista.map(function (p) { return p[3]; }), textposition: 'middle center',
            textfont: { color: cor, size: 14 } };
    }

    function setas(lista, cor, op) {
        op = op || {};
        var hastes = [], pontas = [], dir = [];
        lista.forEach(function (s) {
            var o = s[0], v = s[1], n = Math.hypot(v[0], v[1], v[2]);
            var fim = [o[0] + v[0], o[1] + v[1], o[2] + v[2]];
            hastes.push(o, fim, [null, null, null]);
            pontas.push(fim);
            dir.push([v[0] / n, v[1] / n, v[2] / n]);
        });
        var p = colunas(pontas), d = colunas(dir);
        return [
            curva(hastes, cor, op.largura || 4, op.traco),
            { type: 'cone', x: p[0], y: p[1], z: p[2], u: d[0], v: d[1], w: d[2], anchor: 'tip', sizemode: 'absolute',
                sizeref: op.ponta || 0.2, showscale: false, hoverinfo: 'skip', colorscale: [[0, cor], [1, cor]],
                lighting: { ambient: 0.8, diffuse: 0.3, specular: 0 } }
        ];
    }

    function casca(tipo, dados, cor) {
        var t = { type: tipo, hoverinfo: 'skip', opacity: 0.22, lighting: { ambient: 0.8, diffuse: 0.3, specular: 0 } };
        Object.keys(dados).forEach(function (k) { t[k] = dados[k]; });
        if (tipo === 'surface') {
            t.showscale = false;
            t.colorscale = [[0, cor.guia], [1, cor.guia]];
            t.contours = { x: { highlight: false }, y: { highlight: false }, z: { highlight: false } };
        } else {
            t.color = cor.guia;
        }
        return t;
    }

    function esfera(c, r, cor) {
        var x = [], y = [], z = [], linhas = [], i, k;
        var ponto = function (a, b) {       // a = ângulo polar, b = azimute
            return [c[0] + r * Math.sin(a) * Math.cos(b), c[1] + r * Math.sin(a) * Math.sin(b), c[2] + r * Math.cos(a)];
        };
        for (i = 0; i <= 24; i++) {
            var l = [];
            for (k = 0; k <= 48; k++) l.push(ponto(i * Math.PI / 24, k * Math.PI / 24));
            var col = colunas(l);
            x.push(col[0]); y.push(col[1]); z.push(col[2]);
        }
        [1, 2, 3].forEach(function (j) {      // três paralelos
            for (k = 0; k <= 48; k++) linhas.push(ponto(j * Math.PI / 4, k * Math.PI / 24));
            linhas.push([null, null, null]);
        });
        for (i = 0; i < 4; i++) {             // quatro círculos meridianos
            for (k = 0; k <= 48; k++) linhas.push(ponto(k * Math.PI / 24, i * Math.PI / 4));
            linhas.push([null, null, null]);
        }
        return [casca('surface', { x: x, y: y, z: z }, cor), curva(linhas, cor.guia, 1.5)];
    }

    function caixa(c, s, cor) {
        var v = [], linhas = [], i, j;
        for (i = 0; i < 8; i++) v.push([c[0] + (i & 1 ? s : -s), c[1] + (i & 2 ? s : -s), c[2] + (i & 4 ? s : -s)]);
        for (i = 0; i < 8; i++) for (j = i + 1; j < 8; j++) {
            if ([1, 2, 4].indexOf(i ^ j) >= 0) linhas.push(v[i], v[j], [null, null, null]);      // arestas
        }
        var p = colunas(v);
        return [
            casca('mesh3d', { x: p[0], y: p[1], z: p[2], flatshading: true,
                i: [0, 1, 4, 5, 0, 1, 2, 3, 0, 2, 1, 3], j: [1, 3, 5, 7, 1, 5, 3, 7, 2, 6, 3, 7],
                k: [2, 2, 6, 6, 4, 4, 6, 6, 4, 4, 5, 5] }, cor),
            curva(linhas, cor.guia, 3)
        ];
    }

    function leiaute(cor, op) {
        var eixo = function (f) { return { visible: false, range: f, showspikes: false }; };
        return {
            paper_bgcolor: 'rgba(0, 0, 0, 0)', margin: { l: 0, r: 0, t: 0, b: 0 }, showlegend: false,
            font: { family: 'Inter, sans-serif', size: 12, color: cor.guia },
            scene: {
                xaxis: eixo(op.faixa.x), yaxis: eixo(op.faixa.y), zaxis: eixo(op.faixa.z),
                aspectmode: 'manual', aspectratio: op.aspecto || { x: 1, y: 1, z: 1 },
                camera: { eye: op.camera || { x: 1.25, y: -1.25, z: 0.8 }, center: op.centro || { x: 0, y: 0, z: 0 } }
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
        var desenhar = function () {
            var cor = cores();
            return Plotly.react(div, tracos(cor), leiaute(cor, opcoes),
                { responsive: true, displayModeBar: false, scrollZoom: false });
        };
        desenhar().then(function () {
            if (svg) svg.style.display = 'none';
            new MutationObserver(desenhar).observe(document.documentElement,
                { attributes: true, attributeFilter: ['data-theme'] });
        }).catch(function () { div.style.display = 'none'; });
    }

    window.FG300_3D = { montar: montar, curva: curva, pontos: pontos, rotulos: rotulos, setas: setas,
        esfera: esfera, caixa: caixa, cores: cores };
})();
