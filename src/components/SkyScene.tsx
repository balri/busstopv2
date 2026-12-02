import { useEffect, useRef } from 'react';
import type { SkyState } from '../types';

interface SkySceneProps {
	sky: SkyState | null;
}

interface Star {
	x: number;
	y: number;
	radius: number;
	baseAlpha: number;
	speed: number;
	phase: number;
}

export function SkyScene({ sky }: SkySceneProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		if (!sky?.isNight || !canvasRef.current) return;
		const canvas = canvasRef.current;
		const context = canvas.getContext('2d');
		if (!context) return;

		let animationId = 0;
		let stars: Star[] = [];
		const resize = () => {
			const ratio = window.devicePixelRatio || 1;
			const width = window.innerWidth;
			const height = canvas.clientHeight;
			canvas.width = width * ratio;
			canvas.height = height * ratio;
			stars = Array.from({ length: Math.round(width * 0.6) }, () => ({
				x: Math.random() * canvas.width,
				y: Math.random() * canvas.height,
				radius: (Math.random() * 0.7 + 0.3) * ratio,
				baseAlpha: Math.random() * 0.5 + 0.5,
				speed: Math.random() * 1.5 + 0.5,
				phase: Math.random() * Math.PI * 2,
			}));
		};
		const animate = (time: number) => {
			context.clearRect(0, 0, canvas.width, canvas.height);
			for (const star of stars) {
				const alpha = Math.max(
					0,
					Math.min(
						1,
						star.baseAlpha +
							0.4 * Math.sin((time / 1000) * star.speed + star.phase),
					),
				);
				context.globalAlpha = alpha;
				context.beginPath();
				context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
				context.fillStyle = '#fffbe6';
				context.shadowColor = '#fffbe6';
				context.shadowBlur = 4 * (window.devicePixelRatio || 1);
				context.fill();
			}
			context.globalAlpha = 1;
			animationId = window.requestAnimationFrame(animate);
		};

		resize();
		window.addEventListener('resize', resize);
		animationId = window.requestAnimationFrame(animate);
		return () => {
			window.cancelAnimationFrame(animationId);
			window.removeEventListener('resize', resize);
		};
	}, [sky?.isNight]);

	return (
		<>
			<canvas
				ref={canvasRef}
				className="star-canvas"
				aria-hidden="true"
				style={{ display: sky?.isNight ? 'block' : 'none' }}
			/>
			<div className="sky" aria-hidden="true">
				<span
					className="sun"
					style={{
						...sky?.sunPosition,
						display: sky && !sky.isNight ? 'block' : 'none',
					}}
				>
					☀️
				</span>
				<span
					className="moon"
					style={{
						...sky?.moonPosition,
						display: sky?.isNight ? 'block' : 'none',
					}}
				>
					{sky?.moonPhase}
				</span>
			</div>
		</>
	);
}
