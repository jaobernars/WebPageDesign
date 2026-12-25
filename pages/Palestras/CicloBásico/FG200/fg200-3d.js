/* FG200 — utilitário das figuras 3D (Plotly). Carregar depois do Plotly e antes do <script> da página.
   Adaptado do calc300-3d.js, com superfícies e curvas de nível.

   Uso, na página:
       FG200_3D.montar('p3d-2-3-3', function (cor) {
           return [FG200_3D.superficie(x, y, z, cor, { inicio: -1, fim: -0.3, passo: 0.1 })];
       }, { faixa: { x: [-4, 4], y: [-4, 4], z: [-1, 0] }, aspecto: { x: 1, y: 1, z: 0.7 }, camera: { x: 1, y: 1, z: 0.8 } });

   montar(id, tracos, opcoes): desenha no div.plot3d de id dado. "tracos" recebe as cores do tema e devolve os traços
       do Plotly; é chamada de novo quando o tema muda. Só depois que o Plotly desenha é que o SVG equivalente da mesma
       <figure> é escondido; sem Plotly ou sem WebGL, o SVG continua visível e o div some.
   superficie(x, y, z, cor, niveis): superfície de um tom só; niveis (opcional) = curvas de z constante.
   curva(pontos, cor, largura): linha por uma lista de pontos [x, y, z].
   rotulos(lista, cor): textos [[x, y, z, 'texto'], ...].
   pontos(lista, cor, tamanho): marcadores em [[x, y, z], ...].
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

    function curva(pontos, cor, largura) {
        var c = colunas(pontos);
        return { type: 'scatter3d', mode: 'lines', hoverinfo: 'skip', showlegend: false,
            x: c[0], y: c[1], z: c[2], line: { color: cor, width: largura || 2 } };
    }

    function pontos(lista, cor, tamanho) {
        var c = colunas(lista);
        return { type: 'scatter3d', mode: 'markers', hoverinfo: 'skip', showlegend: false,
            x: c[0], y: c[1], z: c[2], marker: { color: cor, size: tamanho || 5 } };
    }

    function rotulos(lista, cor) {
        var c = colunas(lista);
        return { type: 'scatter3d', mode: 'text', hoverinfo: 'skip', showlegend: false,
            x: c[0], y: c[1], z: c[2], text: lista.map(function (p) { return p[3]; }), textfont: { color: cor, size: 14 } };
    }

    function superficie(x, y, z, cor, niveis) {
        var sem = { highlight: false };
        var cz = niveis ? { show: true, start: niveis.inicio, end: niveis.fim, size: niveis.passo, color: cor.forte,
            width: 2, usecolormap: false, highlight: false } : sem;
        return { type: 'surface', x: x, y: y, z: z, showscale: false, hoverinfo: 'skip', opacity: 0.75,
            colorscale: [[0, cor.guia], [1, cor.guia]], contours: { x: sem, y: sem, z: cz },
            lighting: { ambient: 0.6, diffuse: 0.6, specular: 0 } };
    }

    function leiaute(cor, op) {
        var eixo = function (f) { return { visible: false, range: f, showspikes: false }; };
        return {
            paper_bgcolor: 'rgba(0, 0, 0, 0)', margin: { l: 0, r: 0, t: 0, b: 0 }, showlegend: false,
            font: { family: 'Inter, sans-serif', size: 12, color: cor.guia },
            scene: {
                xaxis: eixo(op.faixa.x), yaxis: eixo(op.faixa.y), zaxis: eixo(op.faixa.z),
                aspectmode: 'manual', aspectratio: op.aspecto || { x: 1, y: 1, z: 1 },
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

    window.FG200_3D = { montar: montar, superficie: superficie, curva: curva, pontos: pontos, rotulos: rotulos, cores: cores };
})();
