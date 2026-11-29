'use strict';

const $ = id => document.getElementById(id);
const fmt = n => Number.isFinite(n) ? Number(n).toPrecision(7) : '—';

const scenarios = {
	normal: {
		A: [
			[10, -1, 0, 0],
			[-1, 10, -2, 0],
			[0, -2, 10, -1],
			[0, 0, -1, 8]
		],
		x: [1, 2, 3, 4]
	},
	stress: {
		A: [
			[10, -1, 0, 0],
			[-1, 10, -2, 0],
			[0, -2, 10, -1],
			[0, 0, -1, 8]
		],
		x: [1.05, 1.9, 3.1, 3.85]
	},
	bad: {
		A: [
			[1, 0, 0, 0],
			[0, 0.01, 0, 0],
			[0, 0, 0.0001, 0],
			[0, 0, 0, 0.000001]
		],
		x: [1, 2, 3, 4]
	}
};

const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const norm = a => Math.hypot(...a);
const mul = (A, x) => A.map(row => dot(row, x));
const sub = (a, b) => a.map((v, i) => v - b[i]);

function load() {
	const s = scenarios[$('scenario').value];
	$('matrix').value = s.A.map(r => r.join(', ')).join('\n');
	$('vector').value = mul(s.A, s.x).join(', ');
	$('results').innerHTML = '';
	$('iterations').innerHTML = '';
	$('plots').innerHTML = '';
	$('reference').innerHTML = '';
	$('interpretation').innerHTML = '';
	$('status').textContent = '';
}

function parse() {
	const A = $('matrix').value.trim().split(/\n/)
		.map(r => r.trim().split(/[\s,;]+/).map(Number));
	const b = $('vector').value.trim().split(/[\s,;]+/).map(Number);

	if (A.length !== 4 || A.some(r => r.length !== 4) || b.length !== 4 ||
		A.flat().concat(b).some(v => !Number.isFinite(v))) {
		throw Error('Introduce exactamente una matriz 4×4 y un vector de 4 números válidos.');
	}

	if (A.some((r, i) => r.some((v, j) =>
		Math.abs(v - A[j][i]) > 1e-10 * Math.max(1, Math.abs(v), Math.abs(A[j][i]))
	))) {
		throw Error('La matriz debe ser simétrica para gradiente conjugado.');
	}

	const L = Array.from({ length: 4 }, () => Array(4).fill(0));
	for (let i = 0; i < 4; i++) {
		for (let j = 0; j <= i; j++) {
			let z = A[i][j];
			for (let k = 0; k < j; k++) {
				z -= L[i][k] * L[j][k];
			}
			if (i === j) {
				if (z <= 1e-14) {
					throw Error('La matriz no es definida positiva (Cholesky falló).');
				}
				L[i][j] = Math.sqrt(z);
			} else {
				L[i][j] = z / L[j][j];
			}
		}
	}

	return { A, b };
}

function direct(A, b) {
	const M = A.map((r, i) => [...r, b[i]]);
	const n = b.length;
	for (let k = 0; k < n; k++) {
		let p = k;
		for (let i = k + 1; i < n; i++) {
			if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
		}
		if (Math.abs(M[p][k]) < 1e-18) throw Error('Matriz singular');
		[M[k], M[p]] = [M[p], M[k]];
		for (let i = k + 1; i < n; i++) {
			const f = M[i][k] / M[k][k];
			for (let j = k; j <= n; j++) {
				M[i][j] -= f * M[k][j];
			}
		}
	}
	const x = Array(n).fill(0);
	for (let i = n - 1; i >= 0; i--) {
		let v = M[i][n];
		for (let j = i + 1; j < n; j++) {
			v -= M[i][j] * x[j];
		}
		x[i] = v / M[i][i];
	}
	return x;
}

function lu(A, b) {
	const n = b.length;
	const L = Array.from({ length: n }, () => Array(n).fill(0));
	const U = Array.from({ length: n }, () => Array(n).fill(0));
	for (let i = 0; i < n; i++) {
		L[i][i] = 1;
		for (let k = i; k < n; k++) {
			let s = 0;
			for (let j = 0; j < i; j++) {
				s += L[i][j] * U[j][k];
			}
			U[i][k] = A[i][k] - s;
		}
		if (Math.abs(U[i][i]) < 1e-15) throw Error('LU sin pivoteo: pivote nulo');
		for (let k = i + 1; k < n; k++) {
			let s = 0;
			for (let j = 0; j < i; j++) {
				s += L[k][j] * U[j][i];
			}
			L[k][i] = (A[k][i] - s) / U[i][i];
		}
	}
	const y = Array(n).fill(0);
	const x = Array(n).fill(0);
	for (let i = 0; i < n; i++) {
		let s = b[i];
		for (let j = 0; j < i; j++) {
			s -= L[i][j] * y[j];
		}
		y[i] = s;
	}
	for (let i = n - 1; i >= 0; i--) {
		let s = y[i];
		for (let j = i + 1; j < n; j++) {
			s -= U[i][j] * x[j];
		}
		x[i] = s / U[i][i];
	}
	return { x, history: [{ k: 1, r: 0 }], converged: true };
}

function iterative(A, b, tol, maxit, type) {
	let x = Array(4).fill(0);
	const hist = [];
	const bn = Math.max(norm(b), 1e-30);
	for (let k = 1; k <= maxit; k++) {
		let y = [...x];
		for (let i = 0; i < 4; i++) {
			let s = b[i];
			for (let j = 0; j < 4; j++) {
				if (j !== i) s -= A[i][j] * (type === 'gs' && j < i ? y[j] : x[j]);
			}
			y[i] = s / A[i][i];
		}
		x = y;
		const r = norm(sub(mul(A, x), b)) / bn;
		hist.push({ k, r });
		if (!Number.isFinite(r) || r > 1e100) break;
		if (r <= tol) return { x, history: hist, converged: true };
	}
	return { x, history: hist, converged: false };
}

function cg(A, b, tol, maxit) {
	let x = Array(4).fill(0);
	let r = [...b];
	let p = [...r];
	let rs = dot(r, r);
	const bn = Math.max(norm(b), 1e-30);
	const hist = [];
	if (Math.sqrt(rs) / bn <= tol) {
		return { x, history: [{ k: 0, r: Math.sqrt(rs) / bn }], converged: true };
	}
	for (let k = 1; k <= maxit; k++) {
		const Ap = mul(A, p);
		const den = dot(p, Ap);
		if (den <= 0 || !Number.isFinite(den)) break;
		const alpha = rs / den;
		x = x.map((v, i) => v + alpha * p[i]);
		r = r.map((v, i) => v - alpha * Ap[i]);
		const rsnew = dot(r, r);
		const rr = norm(sub(mul(A, x), b)) / bn;
		hist.push({ k, r: rr });
		if (rr <= tol) return { x, history: hist, converged: true };
		if (rsnew < 1e-290) break;
		const beta = rsnew / rs;
		p = r.map((v, i) => v + beta * p[i]);
		rs = rsnew;
	}
	return { x, history: hist, converged: false };
}

function condition(A) {
	const inv = Array.from({ length: 4 }, () => Array(4));
	for (let j = 0; j < 4; j++) {
		const e = [0, 0, 0, 0];
		e[j] = 1;
		const col = direct(A, e);
		for (let i = 0; i < 4; i++) {
			inv[i][j] = col[i];
		}
	}
	const inf = M => Math.max(...M.map(row => row.reduce((s, v) => s + Math.abs(v), 0)));
	return inf(A) * inf(inv);
}

function table(headers, rows) {
	return `<div class="scroll"><table><thead><tr>${headers.map(v => `<th>${v}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function plot(methods) {
	const width = 800;
	const height = 260;
	const pad = 45;
	const valid = methods.flatMap(m => m.out.history
		.filter(v => v.r > 0 && Number.isFinite(v.r))
		.map(v => ({ k: v.k, log: Math.log10(v.r) })));
	if (!valid.length) return '';
	const maxK = Math.max(1, ...valid.map(v => v.k));
	const minY = Math.min(-2, ...valid.map(v => v.log));
	const maxY = Math.max(0, ...valid.map(v => v.log));
	const palette = ['#177e89', '#c47b18', '#a44e91', '#596b76'];
	const lines = methods.map((m, idx) => {
		const pts = m.out.history
			.filter(v => v.r > 0 && Number.isFinite(v.r))
			.map(v => `${pad + (v.k / maxK) * (width - 2 * pad)},${height - pad - (Math.log10(v.r) - minY) / (maxY - minY) * (height - 2 * pad)}`)
			.join(' ');
		return `<polyline points="${pts}" fill="none" stroke="${palette[idx]}" stroke-width="2"/>`;
	}).join('');
	return `<h3>Gráfico 1: convergencia (log₁₀ del residuo relativo)</h3><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Convergencia de métodos"><line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="#556"/><line x1="${pad}" y1="${pad}" x2="${pad}" y2="${height - pad}" stroke="#556"/>${lines}<text x="${width / 2}" y="${height - 9}" text-anchor="middle" font-size="14">Iteraciones (0 a ${maxK})</text><text x="${pad + 4}" y="${pad - 12}" font-size="13">log₁₀ residuo (${fmt(minY)} a ${fmt(maxY)})</text></svg><p>${methods.map((m, i) => `<span style="color:${palette[i]}">■</span> ${m.name}`).join(' · ')}</p>`;
}

function solve() {
	try {
		const { A, b } = parse();
		const tol = Number($('tol').value);
		const maxit = Number($('maxit').value);
		if (!Number.isFinite(tol) || tol <= 0 || tol > 0.1 ||
			!Number.isInteger(maxit) || maxit < 1 || maxit > 10000) {
			throw Error('Tolerancia o iteraciones fuera del rango permitido.');
		}
		const ref = direct(A, b);
		const cond = condition(A);
		const methods = [
			{ name: 'Jacobi', out: iterative(A, b, tol, maxit, 'jacobi') },
			{ name: 'Gauss-Seidel', out: iterative(A, b, tol, maxit, 'gs') },
			{ name: 'LU', out: lu(A, b) },
			{ name: 'Gradiente conjugado', out: cg(A, b, tol, maxit) }
		];
		$('status').innerHTML = '<span class="success">Matriz SPD válida · cálculo finalizado.</span>';
		$('reference').innerHTML = `<h3>Referencia directa (eliminación gaussiana con pivoteo parcial)</h3><p>x* = [${ref.map(fmt).join(', ')}] · κ∞(A) = ${fmt(cond)} · ||b||₂ = ${fmt(norm(b))}</p>`;
		const rows = methods.map(m => {
			const x = m.out.x;
			const err = norm(sub(x, ref));
			const rel = norm(ref) > 0 ? err / norm(ref) : null;
			const res = norm(sub(mul(A, x), b));
			const rrel = res / Math.max(norm(b), 1e-30);
			return [
				m.name,
				m.out.converged ? 'Sí' : 'No',
				m.out.history.length,
				`[${x.map(fmt).join(', ')}]`,
				fmt(err),
				rel === null ? 'No definido' : fmt(rel),
				fmt(res),
				fmt(rrel)
			];
		});
		$('results').innerHTML = '<h3>Comparación de métodos y teoría de errores</h3>' +
			table(['Método', 'Convergió', 'Iter.', 'Solución', 'Error abs. ||x−x*||₂', 'Error relativo', 'Residuo ||Ax−b||₂', 'Residuo relativo'], rows);
		$('iterations').innerHTML = '<h3>Tablas de iteraciones (residuo relativo por iteración)</h3>' +
			methods.map(m => `<details><summary>${m.name} · ${m.out.history.length} registros</summary>${table(['Iteración', 'Residuo relativo'], m.out.history.map(v => [v.k, fmt(v.r)]))}</details>`).join('');
		$('plots').innerHTML = plot(methods) +
			`<h3>Gráfico 2: error absoluto de solución por método</h3><svg viewBox="0 0 800 250" role="img" aria-label="Errores absolutos"><line x1="55" y1="210" x2="760" y2="210" stroke="#556"/>${methods.map((m, i) => {
				const e = norm(sub(m.out.x, ref));
				const log = Math.max(0, -Math.log10(Math.max(e, 1e-16)));
				const bar = 170 * (1 - Math.min(log, 16) / 16);
				return `<rect x="${90 + i * 165}" y="${40 + 170 - bar}" width="85" height="${bar}" fill="${['#177e89', '#c47b18', '#a44e91', '#596b76'][i]}"/><text x="${90 + i * 165}" y="230" font-size="12">${['Jacobi', 'G-Seidel', 'LU', 'GC'][i]}</text><text x="${90 + i * 165}" y="${Math.max(24, 205 - bar)}" font-size="11">${fmt(e)}</text>`;
			}).join('')}</svg><p class="help">Las barras muestran una escala visual comprimida del error; los valores numéricos indicados son los errores reales. Para precisión utilice la tabla.</p>`;
		$('interpretation').innerHTML = `<h3>Interpretación de la prueba</h3><p><b>Conclusión numérica:</b> se comparan precisión, residuos y convergencia de cuatro algoritmos sobre el mismo sistema SPD. La condición κ∞=${fmt(cond)} mide sensibilidad del sistema a perturbaciones relativas; un residuo pequeño no garantiza por sí solo un error pequeño en sistemas mal condicionados. El escenario MAL CONDICIONADO puede exigir más iteraciones y precisión.</p><p><b>Interpretación del caso:</b> los coeficientes ayudan a comparar soluciones del sistema lineal. Para obtener un tiempo de umbral habrá que definir D₀, α, β, unidades y un umbral, y resolver la ecuación de raíces en semana 2.</p>`;
	} catch (e) {
		$('status').innerHTML = `<span class="error">${e.message}</span>`;
		['reference', 'results', 'iterations', 'plots', 'interpretation']
			.forEach(id => $(id).innerHTML = '');
	}
}

$('scenario').addEventListener('change', load);
$('load').addEventListener('click', load);
$('solve').addEventListener('click', solve);
load();
solve();
