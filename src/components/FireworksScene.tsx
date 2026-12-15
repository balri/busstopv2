import { useEffect, useRef } from 'react';

interface Rocket {
	x: number;
	y: number;
	targetY: number;
	speed: number;
	color: string;
	trail: Array<{ x: number; y: number }>;
}

interface Spark {
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
	radius: number;
	color: string;
}

const COLORS = ['#ff3864', '#ffd166', '#43d9ff', '#b388ff', '#7cff9b'];
const FRAME_INTERVAL = 1000 / 30;
const MAX_SPARKS = 180;

export function FireworksScene() {
	const canvasRef = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		const canvas = canvasRef.current;
		const context = canvas?.getContext('2d');
		if (!canvas || !context) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		let width = 0;
		let height = 0;
		let animationId = 0;
		let nextLaunch = 0;
		let previousTime = 0;
		let nextFrame = 0;
		const rockets: Rocket[] = [];
		const sparks: Spark[] = [];

		const resize = () => {
			width = canvas.clientWidth;
			height = canvas.clientHeight;
			const ratio = Math.min(
				window.devicePixelRatio || 1,
				1.5,
				Math.sqrt(4_000_000 / Math.max(1, width * height)),
			);
			canvas.width = width * ratio;
			canvas.height = height * ratio;
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
		};

		const launchRocket = () => {
			rockets.push({
				x: 24 + Math.random() * Math.max(1, width - 48),
				y: height + 8,
				targetY: height * (0.12 + Math.random() * 0.38),
				speed: 4.5 + Math.random() * 2,
				color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
				trail: [],
			});
		};

		const burst = (x: number, y: number, color: string) => {
			const count = 42 + Math.floor(Math.random() * 18);
			for (let index = 0; index < count; index += 1) {
				const angle = (Math.PI * 2 * index) / count;
				const speed = 1.2 + Math.random() * 3.8;
				sparks.push({
					x,
					y,
					vx: Math.cos(angle) * speed,
					vy: Math.sin(angle) * speed,
					life: 48 + Math.random() * 42,
					radius: 1.2 + Math.random() * 1.5,
					color:
						Math.random() > 0.22
							? color
							: COLORS[Math.floor(Math.random() * COLORS.length)]!,
				});
			}
			if (sparks.length > MAX_SPARKS) {
				sparks.splice(0, sparks.length - MAX_SPARKS);
			}
		};

		const animate = (time: number) => {
			if (time < nextFrame) {
				animationId = window.requestAnimationFrame(animate);
				return;
			}
			nextFrame = time + FRAME_INTERVAL;
			const delta = previousTime
				? Math.min((time - previousTime) / 16.67, 2.5)
				: 1;
			previousTime = time;
			context.clearRect(0, 0, width, height);
			context.globalCompositeOperation = 'lighter';

			if (time >= nextLaunch) {
				launchRocket();
				nextLaunch = time + 1200 + Math.random() * 1000;
			}

			for (let index = rockets.length - 1; index >= 0; index -= 1) {
				const rocket = rockets[index]!;
				rocket.y -= rocket.speed * delta;
				rocket.trail.push({ x: rocket.x, y: rocket.y });
				if (rocket.trail.length > 7) rocket.trail.shift();

				context.beginPath();
				context.moveTo(rocket.trail[0]!.x, rocket.trail[0]!.y);
				for (const point of rocket.trail) {
					context.lineTo(point.x, point.y);
				}
				context.strokeStyle = rocket.color;
				context.lineWidth = 2;
				context.stroke();

				if (rocket.y <= rocket.targetY) {
					burst(rocket.x, rocket.y, rocket.color);
					rockets.splice(index, 1);
				}
			}

			for (let index = sparks.length - 1; index >= 0; index -= 1) {
				const spark = sparks[index]!;
				spark.x += spark.vx * delta;
				spark.y += spark.vy * delta;
				spark.vx *= 0.985;
				spark.vy = spark.vy * 0.985 + 0.045 * delta;
				spark.life -= delta;

				if (spark.life <= 0) {
					sparks.splice(index, 1);
					continue;
				}

				context.globalAlpha = Math.min(1, spark.life / 18);
				context.beginPath();
				context.arc(
					spark.x,
					spark.y,
					spark.radius * Math.min(1, spark.life / 12),
					0,
					Math.PI * 2,
				);
				context.fillStyle = spark.color;
				context.fill();
			}

			context.globalAlpha = 1;
			context.globalCompositeOperation = 'source-over';
			animationId = window.requestAnimationFrame(animate);
		};

		resize();
		window.addEventListener('resize', resize);
		animationId = window.requestAnimationFrame(animate);
		const handleVisibilityChange = () => {
			if (document.hidden) {
				window.cancelAnimationFrame(animationId);
				animationId = 0;
				previousTime = 0;
				return;
			}
			if (!animationId) {
				animationId = window.requestAnimationFrame(animate);
			}
		};
		document.addEventListener('visibilitychange', handleVisibilityChange);

		return () => {
			window.cancelAnimationFrame(animationId);
			window.removeEventListener('resize', resize);
			document.removeEventListener('visibilitychange', handleVisibilityChange);
		};
	}, []);

	return (
		<canvas
			ref={canvasRef}
			className="new-years-fireworks"
			aria-hidden="true"
		/>
	);
}
