'use strict';
(() => {
	const el = id => document.getElementById(id),
		F = x => Number.isFinite(x) ? Number(x).toPrecision(7) : '—',
		esc = s => String(s).replace(/[&<>"']/g, c => ({
			'&': '&amp;',
			'<': '&lt;',
			'>': '&gt;',
			'"': '&quot;',
			"'": '&#39;'
		} [c]));
	const cfg = {
		detencion: {
			title: 'Detención de emergencia',
			model: 'dx/dt = v; dv/dt = −a. Distancia de reacción = v₀·tr; distancia de frenado = v₀²/(2a).',
			fields: [
				['v0', 'Velocidad inicial (m/s)', 5],
				['a', 'Desaceleración (m/s²)', 1],
				['tr', 'Tiempo de reacción (s)', 1],
				['n', 'Subintervalos (par)', 40]
			],
			sc: {
				NORMAL: {
					v0: 5,
					a: 1,
					tr: 1,
					n: 40
				},
				ESTRES: {
					v0: 7,
					a: .8,
					tr: 1.5,
					n: 40
				},
				MAL_CONDICIONADO: {
					v0: 5,
					a: .005,
					tr: 1,
					n: 40
				}
			}
		},
		deterioro: {
			title: 'Deterioro mecánico',
			model: 'D(t)=D₀+αt+βt²; se busca D(t)=umbral. Tiempo en días, D sin unidad.',
			fields: [
				['d0', 'Deterioro inicial', .1],
				['alpha', 'α (por día)', .02],
				['beta', 'β (por día²)', .001],
				['threshold', 'Umbral', .8],
				['n', 'Subintervalos (par)', 40]
			],
			sc: {
				NORMAL: {
					d0: .1,
					alpha: .02,
					beta: .001,
					threshold: .8,
					n: 40
				},
				ESTRES: {
					d0: .15,
					alpha: .04,
					beta: .002,
					threshold: .8,
					n: 40
				},
				MAL_CONDICIONADO: {
					d0: .1,
					alpha: .02,
					beta: 0,
					threshold: .100001,
					n: 40
				}
			}
		},
		oscilaciones: {
			title: 'Oscilaciones por viento',
			model: "x'=v; v'=(F(t)−cv−kx)/m; F(t)=F₀·sin(ωt). Modelo simplificado de una cabina.",
			fields: [
				['m', 'Masa (kg)', 1000],
				['c', 'Amortiguamiento (N·s/m)', 400],
				['k', 'Rigidez (N/m)', 2000],
				['f0', 'Fuerza máxima (N)', 0],
				['omega', 'Frecuencia angular (rad/s)', 1],
				['x0', 'Desplazamiento inicial (m)', .3],
				['T', 'Duración (s)', 20],
				['n', 'Subintervalos (par)', 80]
			],
			sc: {
				NORMAL: {
					m: 1000,
					c: 400,
					k: 2000,
					f0: 0,
					omega: 1,
					x0: .3,
					T: 20,
					n: 80
				},
				ESTRES: {
					m: 1000,
					c: 180,
					k: 2000,
					f0: 300,
					omega: 1.4,
					x0: .3,
					T: 20,
					n: 80
				},
				MAL_CONDICIONADO: {
					m: 1000,
					c: 1,
					k: 2000,
					f0: 0,
					omega: 1,
					x0: .3,
					T: 20,
					n: 80
				}
			}
		},
		sensores: {
			title: 'Reconstrucción de sensores',
			model: 'Señal sintética y(t)=sin(t). Se ocultan puntos para comprobar los errores sin utilizar sus valores al interpolar.',
			fields: [
				['nodes', 'Nodos conocidos', 7],
				['noise', 'Amplitud de ruido', 0],
				['T', 'Intervalo final (rad)', 6.283185307179586]
			],
			sc: {
				NORMAL: {
					nodes: 7,
					noise: 0,
					T: 6.283185307179586
				},
				ESTRES: {
					nodes: 9,
					noise: .08,
					T: 6.283185307179586
				},
				MAL_CONDICIONADO: {
					nodes: 17,
					noise: 0,
					T: 12.566370614359172
				}
			}
		}
	};
	let current = null;

	function tble(h, r) {
		return `<div class="scroll"><table><thead><tr>${h.map(v=>`<th>${esc(v)}</th>`).join('')}</tr></thead><tbody>${r.map(row=>`<tr>${row.map(v=>`<td>${esc(String(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
	}

	function graph(series, title, ylabel) {
		let w = 850,
			h = 280,
			p = 48,
			all = series.flatMap(s => s.points).filter(q => Number.isFinite(q[0]) && Number.isFinite(q[1]));
		if (!all.length) return '';
		let xmin = Math.min(...all.map(q => q[0])),
			xmax = Math.max(...all.map(q => q[0])),
			ymin = Math.min(...all.map(q => q[1])),
			ymax = Math.max(...all.map(q => q[1]));
		if (xmin === xmax) xmax = xmin + 1;
		if (ymin === ymax) {
			ymin -= 1;
			ymax += 1
		}
		let palette = ['#087a6b', '#d28a25', '#9d58aa', '#477bb3'];
		return `<h4>${esc(title)}</h4><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><line x1="${p}" y1="${h-p}" x2="${w-p}" y2="${h-p}" stroke="#556"/><line x1="${p}" y1="${p}" x2="${p}" y2="${h-p}" stroke="#556"/><text x="${p}" y="${p-12}" font-size="13">${esc(ylabel)}: ${F(ymin)} a ${F(ymax)}</text><text x="${w/2}" y="${h-9}" font-size="13">Tiempo / punto: ${F(xmin)} a ${F(xmax)}</text>${series.map((s,i)=>`<polyline fill="none" stroke="${palette[i%4]}" stroke-width="2" points="${s.points.filter(q=>Number.isFinite(q[1])).map(q=>`${p+(q[0]-xmin)/(xmax-xmin)*(w-2*p)},${h-p-(q[1]-ymin)/(ymax-ymin)*(h-2*p)}`).join(' ')}"/>`).join('')}</svg><p class="help">${series.map((s,i)=>`<span style="color:${palette[i%4]}">■</span> ${esc(s.name)}`).join(' · ')}</p>`
	}

	function met(name, approx, ref, hist, extra = {}) {
		let err = Math.abs(approx - ref);
		return {
			name,
			approx,
			reference: ref,
			history: hist.map((q, i) => ({
				numero: i + 1,
				aproximacion: q.x ?? q.value ?? q.y ?? q,
				residual: q.r ?? null,
				error_abs: q.e ?? null,
				error_rel: null
			})),
			error_abs: err,
			error_rel: Math.abs(ref) > 1e-14 ? err / Math.abs(ref) : null,
			convergio: extra.convergio !== false,
			config: extra
		}
	}

	function validate(key, p) {
		for (let [k] of cfg[key].fields)
			if (!Number.isFinite(p[k])) throw Error(`El parámetro ${k} debe ser un número válido`);
		if (key !== 'sensores') {
			if (!Number.isInteger(p.n) || p.n < 4 || p.n > 2000 || p.n % 2) throw Error('Los subintervalos deben ser pares entre 4 y 2000')
		}
		if (key === 'detencion' && (p.v0 <= 0 || p.a <= 0 || p.tr < 0)) throw Error('Velocidad y desaceleración deben ser positivas; reacción no negativa');
		if (key === 'deterioro' && (p.alpha < 0 || p.beta < 0 || p.threshold <= p.d0 || p.alpha + p.beta <= 0)) throw Error('El umbral debe superar D₀ y debe existir crecimiento positivo');
		if (key === 'oscilaciones' && (p.m <= 0 || p.k <= 0 || p.c < 0 || p.T <= 0 || p.T > 200 || p.omega < 0)) throw Error('Masa, rigidez y duración positivas; amortiguamiento y frecuencia no negativos');
		if (key === 'sensores' && (!Number.isInteger(p.nodes) || p.nodes < 4 || p.nodes > 21 || p.noise < 0 || p.noise > 1 || p.T <= 0 || p.T > 30)) throw Error('Nodos 4–21, ruido 0–1, intervalo 0–30')
	}

	function roots(f, df, a, b, ref) {
		return ['Bisección', 'Newton-Raphson', 'Secante'].map(name => {
			let out = N.root(f, df, a, b, 1e-9, 100, name);
			return met(name, out.x, ref, out.hist.map(z => ({
				x: z.x,
				r: z.r,
				e: Math.abs(z.x - ref)
			})), {
				convergio: out.converged,
				tolerancia: 1e-9,
				max_iter: 100
			})
		})
	}

	function runDet(p) {
		let T = p.v0 / p.a,
			ref = p.v0 * T / 2,
			vel = t => Math.max(0, p.v0 - p.a * t),
			f = (t, y) => [y[1], -p.a],
			r2 = N.rk(f, [0, p.v0], T, p.n, 2),
			r4 = N.rk(f, [0, p.v0], T, p.n, 4),
			h = T / p.n;
		let methods = [met('RK2: distancia', r2.at(-1).y[0], ref, r2.map(z => ({
			x: z.y[0],
			e: Math.abs(z.y[0] - (p.v0 * z.t - p.a * z.t * z.t / 2))
		})), {
			paso: h
		}), met('RK4: distancia', r4.at(-1).y[0], ref, r4.map(z => ({
			x: z.y[0],
			e: Math.abs(z.y[0] - (p.v0 * z.t - p.a * z.t * z.t / 2))
		})), {
			paso: h
		}), met('Trapecio', N.trap(r4.map(z => vel(z.t)), h), ref, [], {
			paso: h
		}), met('Simpson 1/3', N.simpson(r4.map(z => vel(z.t)), h), ref, [], {
			paso: h
		}), met('Romberg', N.romberg(vel, 0, T).value, ref, N.romberg(vel, 0, T).rows.map(z => ({
			x: z.at(-1)
		})))];
		methods.push(...roots(t => p.v0 - p.a * t, () => -p.a, 0, 2 * T, T));
		let curves = [{
			name: 'Referencia v(t)',
			points: r4.map(z => [z.t, vel(z.t)])
		}, {
			name: 'RK2 v(t)',
			points: r2.map(z => [z.t, z.y[1]])
		}, {
			name: 'RK4 v(t)',
			points: r4.map(z => [z.t, z.y[1]])
		}];
		return {
			methods,
			curves,
			errors: [{
				name: 'RK2',
				points: r2.map(z => [z.t, Math.abs(z.y[0] - (p.v0 * z.t - p.a * z.t * z.t / 2))])
			}, {
				name: 'RK4',
				points: r4.map(z => [z.t, Math.abs(z.y[0] - (p.v0 * z.t - p.a * z.t * z.t / 2))])
			}],
			numeric: `Tiempo de frenado ${F(T)} s. Distancia por referencia ${F(ref)} m. Paso h=${F(h)} s. El escenario de desaceleración muy pequeña hace t=v₀/a sensible a cambios en a: sensibilidad relativa aproximadamente 1 frente a cambios relativos pequeños en a; el tiempo grande por sí solo no demuestra mal condicionamiento.`,
			physical: `La cabina hipotética recorrería ${F(p.v0*p.tr+ref)} m en total, incluyendo ${F(p.v0*p.tr)} m de reacción. La distancia total incluye el recorrido durante el tiempo de reacción.`,
			indicator: `t=${F(T)} s; distancia total=${F(p.v0*p.tr+ref)} m`
		}
	}

	function runDeter(p) {
		let f = t => p.d0 + p.alpha * t + p.beta * t * t - p.threshold,
			df = t => p.alpha + 2 * p.beta * t,
			ref = p.beta > 0 ? 2 * (p.threshold - p.d0) / (p.alpha + Math.sqrt(p.alpha * p.alpha + 4 * p.beta * (p.threshold - p.d0))) : (p.threshold - p.d0) / p.alpha,
			rt = roots(f, df, 0, Math.max(1, ref * 2), ref),
			time = Array.from({
				length: p.n + 1
			}, (_, i) => i * ref * 1.3 / p.n),
			rate = t => p.alpha + 2 * p.beta * t,
			integral = p.threshold - p.d0;
		rt.push(met('Trapecio tasa', N.trap(time.map(rate), time[1]), p.alpha * ref * 1.3 + p.beta * (ref * 1.3) ** 2, [], {
			paso: time[1]
		}));
		let R = N.romberg(rate, 0, ref);
		rt.push(met('Romberg tasa', R.value, integral, R.rows.map(row => ({
			x: row.at(-1)
		}))));
		let cond = p.beta === 0 && Math.abs(p.threshold - p.d0) < .0001 ? 'La raíz es sensible a perturbaciones ABSOLUTAS del umbral: Δt=Δumbral/α; no se debe confundir con un fallo del algoritmo.' : 'La sensibilidad depende de D′(t)=α+2βt; si es pequeña, una perturbación absoluta del umbral produce mayor cambio de tiempo.';
		return {
			methods: rt,
			curves: [{
				name: 'Deterioro D(t)',
				points: time.map(t => [t, f(t) + p.threshold])
			}, {
				name: 'Umbral',
				points: time.map(t => [t, p.threshold])
			}],
			errors: rt.slice(0, 3).map(m => ({
				name: m.name,
				points: m.history.map(z => [z.numero, z.error_abs])
			})),
			numeric: `Raíz analítica ${F(ref)} días. ${cond}`,
			physical: `El indicador de deterioro llega al umbral ${F(p.threshold)} en ${F(ref)} días.`,
			indicator: `Umbral en ${F(ref)} días`
		}
	}

	function runOsc(p) {
		let force = t => p.f0 * Math.sin(p.omega * t),
			f = (t, y) => [y[1], (force(t) - p.c * y[1] - p.k * y[0]) / p.m],
			r2 = N.rk(f, [p.x0, 0], p.T, p.n, 2),
			r4 = N.rk(f, [p.x0, 0], p.T, p.n, 4),
			fine = N.rk(f, [p.x0, 0], p.T, Math.min(16000, p.n * 32), 4),
			ref = fine.at(-1).y[0],
			h = p.T / p.n,
			methods = [met('RK2: x(T)', r2.at(-1).y[0], ref, r2.map(z => ({
				x: z.y[0]
			})), {
				paso: h
			}), met('RK4: x(T)', r4.at(-1).y[0], ref, r4.map(z => ({
				x: z.y[0]
			})), {
				paso: h
			})],
			square = r4.map(z => z.y[0] ** 2),
			integral = N.simpson(square, h),
			trap = N.trap(square, h),
			high = N.simpson(fine.map(z => z.y[0] ** 2), p.T / (fine.length - 1));
		methods.push(met('Trapecio ∫x²dt', trap, high, [], {
			paso: h
		}), met('Simpson ∫x²dt', integral, high, [], {
			paso: h
		}));
		let zeta = p.c / (2 * Math.sqrt(p.k * p.m)),
			w = Math.sqrt(p.k / p.m),
			wd = w * Math.sqrt(Math.max(0, 1 - zeta * zeta));
		let analytic = t => p.x0 * Math.exp(-zeta * w * t) * (Math.cos(wd * t) + zeta * w / Math.max(wd, 1e-12) * Math.sin(wd * t));
		let hasAnalytic = p.f0 === 0 && zeta < 1;
		if (hasAnalytic) {
			methods[0].reference = analytic(p.T);
			methods[0].error_abs = Math.abs(methods[0].approx - analytic(p.T));
			methods[1].reference = analytic(p.T);
			methods[1].error_abs = Math.abs(methods[1].approx - analytic(p.T))
		}
		return {
			methods,
			curves: [{
				name: 'RK2',
				points: r2.map(z => [z.t, z.y[0]])
			}, {
				name: 'RK4',
				points: r4.map(z => [z.t, z.y[0]])
			}, {
				name: hasAnalytic ? 'Analítica' : 'Referencia RK4 refinada',
				points: r4.map(z => [z.t, hasAnalytic ? analytic(z.t) : fine[Math.round(z.t / p.T * (fine.length - 1))].y[0]])
			}],
			errors: [{
				name: 'Error RK2',
				points: r2.map(z => [z.t, Math.abs(z.y[0] - (hasAnalytic ? analytic(z.t) : fine[Math.round(z.t / p.T * (fine.length - 1))].y[0]))])
			}, {
				name: 'Error RK4',
				points: r4.map(z => [z.t, Math.abs(z.y[0] - (hasAnalytic ? analytic(z.t) : fine[Math.round(z.t / p.T * (fine.length - 1))].y[0]))])
			}],
			numeric: `Referencia ${hasAnalytic?'analítica subamortiguada':'RK4 con paso 32 veces menor'}; ζ=${F(zeta)}. Integral ∫x²dt=${F(integral)} m²·s, no es energía. El amortiguamiento débil permite que las oscilaciones duren más; esto no prueba por sí solo que el problema sea mal condicionado.`,
			physical: `Amplitud máxima calculada ${F(Math.max(...r4.map(z=>Math.abs(z.y[0]))))} m.`,
			indicator: `Máxima amplitud ${F(Math.max(...r4.map(z=>Math.abs(z.y[0]))))} m`
		}
	}

	function runSensors(p) {
		let xs = Array.from({
				length: p.nodes
			}, (_, i) => p.T * i / (p.nodes - 1)),
			ys = xs.map((x, i) => Math.sin(x) + p.noise * Math.sin(7 * i + 1)),
			c = N.newtonCoeffs(xs, ys),
			s = N.spline(xs, ys),
			fun = [
				['Lagrange', t => N.lagrange(xs, ys, t)],
				['Newton dividido', t => N.newton(xs, c, t)],
				['Spline cúbico natural', s]
			],
			hidden = Array.from({
				length: 2 * (p.nodes - 1)
			}, (_, i) => p.T * (i + .5) / (2 * (p.nodes - 1))),
			methods = fun.map(([name, g]) => {
				let hist = hidden.map(t => ({
						x: g(t),
						e: Math.abs(g(t) - Math.sin(t)),
						r: Math.abs(g(t) - Math.sin(t))
					})),
					mae = hist.reduce((a, b) => a + b.e, 0) / hist.length;
				return met(name + ' (error medio)', mae, 0, hist, {
					paso: p.T / (p.nodes - 1)
				})
			}),
			curve = Array.from({
				length: 201
			}, (_, i) => p.T * i / 200);
		return {
			methods,
			curves: [{
				name: 'Referencia sin(t)',
				points: curve.map(t => [t, Math.sin(t)])
			}, ...fun.map(([name, g]) => ({
				name,
				points: curve.map(t => [t, g(t)])
			}))],
			errors: fun.map(([name, g]) => ({
				name,
				points: hidden.map(t => [t, Math.abs(g(t) - Math.sin(t))])
			})),
			numeric: `Se ocultaron ${hidden.length} puntos de prueba. Los valores reales ocultos no se usaron para interpolar. Lagrange y Newton representan el mismo polinomio; spline usa tramos cúbicos. Nodos equiespaciados de grado alto pueden amplificar oscilaciones.`,
			physical: `Los valores estimados completan los puntos que faltan en la señal. Compara los errores para elegir el método que mejor se ajusta en esta prueba.`,
			indicator: `Error medio: ${methods.map(m=>m.name+': '+F(m.approx)).join(' · ')}`
		}
	}

	const fieldHelp = {
		detencion: {
			v0: '¿Qué es? La velocidad antes de frenar. ¿Qué colocar? Por ejemplo 5 significa 5 metros por segundo.',
			a: '¿Qué es? Cuánto baja la velocidad cada segundo. ¿Qué colocar? Por ejemplo 1 m/s².',
			tr: '¿Qué es? Los segundos que pasan antes de comenzar a frenar. ¿Qué colocar? Por ejemplo 1.',
			n: '¿Qué es? La cantidad de partes del cálculo. ¿Qué colocar? Un número par, como 40.'
		},
		deterioro: {
			d0: '¿Qué es? El desgaste al comenzar. ¿Qué colocar? Por ejemplo 0.1.',
			alpha: '¿Qué es? Cuánto aumenta el desgaste por día. ¿Qué colocar? Por ejemplo 0.02.',
			beta: '¿Para qué sirve? Representa un desgaste que se acelera con el tiempo. ¿Qué colocar? Por ejemplo 0.001.',
			threshold: '¿Qué es? El límite de desgaste que queremos encontrar. ¿Qué colocar? Por ejemplo 0.8.',
			n: '¿Para qué sirve? Divide el tiempo en partes para calcular. ¿Qué colocar? Un número par, como 40.'
		},
		oscilaciones: {
			m: '¿Qué es? La masa que se mueve. ¿Qué colocar? Por ejemplo 1000 kg.',
			c: '¿Qué es? La resistencia que va frenando el vaivén. ¿Qué colocar? Por ejemplo 400.',
			k: '¿Qué es? Qué tan fuerte el sistema intenta volver al centro. ¿Qué colocar? Por ejemplo 2000.',
			f0: '¿Qué es? La fuerza máxima que empuja el sistema. ¿Qué colocar? 0 significa que no hay empuje externo.',
			omega: '¿Qué es? Qué tan rápido cambia la fuerza. ¿Qué colocar? Por ejemplo 1.',
			x0: '¿Qué es? Cuánto está desplazada la cabina al comenzar. ¿Qué colocar? Por ejemplo 0.3 metros.',
			T: '¿Qué es? Cuántos segundos queremos observar. ¿Qué colocar? Por ejemplo 20.',
			n: '¿Para qué sirve? Divide el tiempo en partes. ¿Qué colocar? Un número par, como 80.'
		},
		sensores: {
			nodes: '¿Qué son? Los puntos conocidos con los que dibujamos la curva. ¿Qué colocar? Por ejemplo 7.',
			noise: '¿Qué es? Una pequeña variación en los datos. ¿Qué colocar? 0 significa sin ruido.',
			T: '¿Qué es? Hasta dónde llega el intervalo de la señal. ¿Qué colocar? Por ejemplo 6.2832.'
		}
	};

	const methodHelp = {
		'RK2': 'Resuelve el movimiento avanzando paso a paso y haciendo dos evaluaciones en cada paso.',
		'RK4': 'Resuelve el movimiento paso a paso con cuatro evaluaciones para mejorar la aproximación.',
		'Trapecio': 'Calcula un área aproximándola con trapecios. Aquí ayuda a sumar cambios a lo largo del tiempo.',
		'Simpson': 'Calcula un área usando curvas parabólicas en lugar de segmentos rectos.',
		'Romberg': 'Repite una integración con pasos más pequeños y combina los resultados.',
		'Bisección': 'Busca el instante que cumple la condición dividiendo un intervalo en mitades.',
		'Newton-Raphson': 'Busca una solución corrigiendo una estimación mediante la pendiente de la función.',
		'Secante': 'Busca una solución utilizando la recta que une dos aproximaciones.',
		'Lagrange': 'Construye una curva que pasa por los puntos conocidos.',
		'Newton dividido': 'Construye el mismo polinomio interpolador de Lagrange, pero con diferencias divididas.',
		'Spline': 'Une varias curvas cúbicas suaves para estimar valores entre puntos.'
	};

	function explainMethod(name) {
		const key = Object.keys(methodHelp).find(k => name.startsWith(k));
		return key ? methodHelp[key] : 'Compara este resultado con el valor de referencia y observa el error.';
	}

	function render() {
		let key = el('module').value,
			sc = el('scenario2').value,
			c = cfg[key],
			p = c.sc[sc];
		el('model').textContent = c.model;
		el('parameters').innerHTML = c.fields.map(([k, label]) => `<label>${esc(label)}<small class="field-help">${esc(fieldHelp[key][k] || 'Introduce un número para realizar el cálculo.')}</small><input type="number" id="p_${k}" step="any" value="${p[k]}"></label>`).join('');
		el('source').textContent = 'Selecciona un escenario para cargar sus valores iniciales. Puedes cambiarlos antes de ejecutar.';
		el('output2').innerHTML = '';
		current = null
	}

	function execute() {
		try {
			let key = el('module').value,
				scenario = el('scenario2').value,
				p = Object.fromEntries(cfg[key].fields.map(([k]) => [k, Number(el('p_' + k).value)]));
			validate(key, p);
			let t0 = performance.now(),
				out = ({
					detencion: runDet,
					deterioro: runDeter,
					oscilaciones: runOsc,
					sensores: runSensors
				})[key](p),
				elapsed = performance.now() - t0;
			current = {
				module: key,
				scenario,
				params: p,
				source: 'Sintético académico',
				methods: out.methods,
				indicator: out.indicator,
				numeric: out.numeric,
				physical: out.physical,
				charts: {
					curves: out.curves,
					errors: out.errors
				},
				elapsed,
				model_version: '2.0'
			};
			display(current);
			el('msg2').textContent = 'Simulación completada. Puedes guardarla en MySQL.'
		} catch (e) {
			el('msg2').textContent = 'Error: ' + e.message
		}
	}

	function display(s) {
		let rows = s.methods.map(m => [m.name, F(m.approx), F(m.reference), F(m.error_abs), m.error_rel === null ? 'No definido' : F(m.error_rel), m.history.length, m.convergio ? 'Sí' : 'No']);
		el('output2').innerHTML = `<h3>Resultados: ${esc(s.indicator)}</h3>` + `<p class="help">Aproximación: respuesta del método. Referencia: valor con el que comparamos. Error absoluto: diferencia entre ambos. Error relativo: diferencia comparada con la referencia. Convergió: si el método cumplió su criterio de parada.</p>` + tble(['Método', 'Aproximación', 'Referencia', 'Error absoluto', 'Error relativo', 'Registros', 'Convergió'], rows) + `<h3>Iteraciones / refinamiento</h3><p class="help">¿Para qué sirve esta tabla? Muestra cómo avanza cada método y si se acerca a la respuesta.</p>` + s.methods.map(m => `<details><summary>${esc(m.name)} (${m.history.length} registros)</summary><p class="help">${esc(explainMethod(m.name))}</p>${m.history.length?tble(['Nº','Aproximación','Residual','Error absoluto'],m.history.slice(0,250).map(z=>[z.numero,F(z.aproximacion),z.residual==null?'—':F(z.residual),z.error_abs==null?'—':F(z.error_abs)])):'Método sin iteraciones internas almacenadas.'}</details>`).join('') + `<p class="help">Gráfico 1: muestra cómo cambia el resultado y permite comparar los métodos. Gráfico 2: muestra cuánto se alejan de la referencia; un error menor indica mayor cercanía.</p>` + graph(s.charts.curves, 'Gráfico 1 · Solución y comparación', 'Magnitud') + graph(s.charts.errors, 'Gráfico 2 · Error o convergencia', 'Error absoluto') + `<h3>Conclusión numérica</h3><p>${esc(s.numeric)}</p><h3>Conclusión del problema</h3><p>${esc(s.physical)}</p><p class="help">Las referencias refinadas son aproximaciones independientes de mayor resolución, no pruebas de exactitud absoluta. Los errores relativos se omiten cuando la referencia es cero.</p>`
	}
	async function api(action, data) {
		let response = await fetch('api/' + action.split('?')[0] + '.php' + (action.includes('?') ? '?' + action.split('?').slice(1).join('?') : ''), {
			method: data ? 'POST' : 'GET',
			headers: {
				'Content-Type': 'application/json'
			},
			body: data ? JSON.stringify(data) : undefined
		});
		let obj = await response.json();
		if (!response.ok || !obj.ok) throw Error(obj.error || 'No se pudo consultar MySQL');
		return obj
	}
	async function save() {
		if (!current) {
			el('msg2').textContent = 'Ejecuta primero una simulación';
			return
		}
		try {
			let res = await api('guardar', current);
			el('msg2').textContent = 'Guardado en MySQL: simulación #' + res.id;
			await history()
		} catch (e) {
			el('msg2').textContent = 'No guardado: ' + e.message
		}
	}
	async function history() {
		try {
			let r = await api('historial');
			el('history').innerHTML = tble(['ID', 'Caso', 'Escenario', 'Fecha', 'Acción'], r.items.map(z => [z.id, z.caso, z.tipo, z.fecha, 'Abrir con botón #' + z.id])) + r.items.map(z => `<button type="button" data-open="${z.id}">Abrir #${z.id}</button>`).join(' ');
			el('history').querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => open(Number(b.dataset.open))))
		} catch (e) {
			el('history').textContent = 'Historial no disponible: ' + e.message
		}
	}
	async function open(id) {
		try {
			let r = await api('abrir?id=' + encodeURIComponent(id));
			let s = r.simulation;
			current = s;
			el('module').value = s.module;
			el('scenario2').value = s.scenario;
			render();
			for (let [k, v] of Object.entries(s.params))
				if (el('p_' + k)) el('p_' + k).value = v;
			current = s;
			display(s);
			el('msg2').textContent = 'Abierta simulación #' + id + ' desde MySQL. Puedes relanzarla.';
			el('lab2').scrollIntoView({
				behavior: 'smooth'
			})
		} catch (e) {
			el('msg2').textContent = 'Error al abrir: ' + e.message
		}
	}
	el('module').addEventListener('change', render);
	el('scenario2').addEventListener('change', render);
	el('run2').addEventListener('click', execute);
	el('save2').addEventListener('click', save);
	el('reload2').addEventListener('click', execute);
	el('historybtn').addEventListener('click', history);
	render();
})();