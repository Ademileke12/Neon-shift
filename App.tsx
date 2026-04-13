
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, ShapeType, Player, Obstacle, Particle, Vector2D } from './types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_Y, PHYSICS, BASE_SPEED, MAX_TRAIL_LENGTH, SPEED_SCALING_FACTOR, MAX_SPEED } from './constants';
import { getMotivationalQuote } from './services/geminiService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [quote, setQuote] = useState("WAITING FOR INPUT...");
  const [isFlashing, setIsFlashing] = useState(false);
  const [currentDisplaySpeed, setCurrentDisplaySpeed] = useState(BASE_SPEED);
  const [isAdded, setIsAdded] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  
  const playerRef = useRef<Player>({
    x: 150,
    y: GROUND_Y - 40,
    width: 40,
    height: 40,
    dy: 0,
    shape: ShapeType.CUBE,
    isGrounded: true,
    trail: [],
    rotation: 0
  });
  
  const obstaclesRef = useRef<Obstacle[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const distanceRef = useRef(0);
  const speedRef = useRef(BASE_SPEED);

  const initGame = () => {
    playerRef.current = {
      x: 150,
      y: GROUND_Y - 40,
      width: 40,
      height: 40,
      dy: 0,
      shape: ShapeType.CUBE,
      isGrounded: true,
      trail: [],
      rotation: 0
    };
    obstaclesRef.current = [];
    particlesRef.current = [];
    distanceRef.current = 0;
    speedRef.current = BASE_SPEED;
    setCurrentDisplaySpeed(BASE_SPEED);
    setScore(0);
    setGameState(GameState.PLAYING);
    generateObstacles(0);
  };

  const generateObstacles = (startX: number) => {
    const types: ('SPIKE' | 'BLOCK' | 'MATRIX')[] = ['SPIKE', 'BLOCK', 'SPIKE', 'BLOCK', 'MATRIX'];
    let currentX = startX + 800;
    
    for (let i = 0; i < 20; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      const obs: Obstacle = {
        x: currentX,
        y: type === 'SPIKE' ? GROUND_Y - 30 : type === 'BLOCK' ? GROUND_Y - 80 : GROUND_Y - 150,
        width: type === 'MATRIX' ? 50 : 40,
        height: type === 'MATRIX' ? 50 : 40,
        type: type,
        targetShape: type === 'MATRIX' ? (Math.random() > 0.5 ? ShapeType.TRIANGLE : ShapeType.SPHERE) : undefined
      };
      obstaclesRef.current.push(obs);
      currentX += 450 + Math.random() * 350;
    }
  };

  const jump = () => {
    if (gameState !== GameState.PLAYING) return;
    const player = playerRef.current;
    if (player.isGrounded) {
      player.dy = PHYSICS[player.shape].jumpForce;
      player.isGrounded = false;
      createJumpParticles(player.x, GROUND_Y);
    }
  };

  const createJumpParticles = (x: number, y: number) => {
    for (let i = 0; i < 10; i++) {
      particlesRef.current.push({
        x, y,
        vx: (Math.random() - 0.5) * 5,
        vy: -Math.random() * 3,
        life: 1,
        color: PHYSICS[playerRef.current.shape].color,
        size: Math.random() * 3 + 1
      });
    }
  };

  const createDeathParticles = (x: number, y: number) => {
    for (let i = 0; i < 40; i++) {
      particlesRef.current.push({
        x, y,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 0.5) * 15,
        life: 1,
        color: PHYSICS[playerRef.current.shape].color,
        size: Math.random() * 5 + 2
      });
    }
  };

  const handleGameOver = async () => {
    setGameState(GameState.GAMEOVER);
    createDeathParticles(playerRef.current.x, playerRef.current.y);
    const finalScore = Math.floor(distanceRef.current / 10);
    if (finalScore > bestScore) setBestScore(finalScore);
    const q = await getMotivationalQuote(finalScore);
    setQuote(q);
  };

  const update = () => {
    const player = playerRef.current;
    const phys = PHYSICS[player.shape];

    if (speedRef.current < MAX_SPEED) {
      speedRef.current += SPEED_SCALING_FACTOR;
    }

    player.y += player.dy;
    player.dy += phys.gravity;

    if (player.y + player.height > GROUND_Y) {
      player.y = GROUND_Y - player.height;
      player.dy = 0;
      player.isGrounded = true;
    }

    if (!player.isGrounded) {
      player.rotation += 0.15;
    } else {
      player.rotation = Math.round(player.rotation / (Math.PI / 2)) * (Math.PI / 2);
    }

    player.trail.push({ x: player.x, y: player.y });
    if (player.trail.length > MAX_TRAIL_LENGTH) player.trail.shift();

    distanceRef.current += speedRef.current;
    const newScore = Math.floor(distanceRef.current / 10);
    setScore(newScore);

    if (newScore % 5 === 0) {
      setCurrentDisplaySpeed(parseFloat(speedRef.current.toFixed(1)));
    }

    obstaclesRef.current.forEach((obs, index) => {
      obs.x -= speedRef.current;
      if (
        player.x < obs.x + obs.width &&
        player.x + player.width > obs.x &&
        player.y < obs.y + obs.height &&
        player.y + player.height > obs.y
      ) {
        if (obs.type === 'MATRIX' && obs.targetShape) {
          player.shape = obs.targetShape;
          obstaclesRef.current.splice(index, 1);
          setIsFlashing(true);
          setTimeout(() => setIsFlashing(false), 150);
          createDeathParticles(player.x, player.y);
          speedRef.current = Math.min(speedRef.current + 0.6, MAX_SPEED);
        } else {
          handleGameOver();
        }
      }
    });

    obstaclesRef.current = obstaclesRef.current.filter(obs => obs.x + obs.width > -100);
    if (obstaclesRef.current.length < 10) generateObstacles(distanceRef.current);

    particlesRef.current.forEach(p => {
      p.x += p.vx - speedRef.current * 0.5;
      p.y += p.vy;
      p.life -= 0.02;
    });
    particlesRef.current = particlesRef.current.filter(p => p.life > 0);
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // BG Grid with parallax
    ctx.strokeStyle = '#0a1015';
    ctx.lineWidth = 1;
    const offset = distanceRef.current % 50;
    for (let i = 0; i < CANVAS_WIDTH + 50; i += 50) {
      ctx.beginPath();
      ctx.moveTo(i - offset, 0);
      ctx.lineTo(i - offset, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let i = 0; i < CANVAS_HEIGHT; i += 50) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(CANVAS_WIDTH, i);
      ctx.stroke();
    }

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
    ctx.stroke();

    const player = playerRef.current;
    const phys = PHYSICS[player.shape];

    ctx.lineWidth = 2;
    player.trail.forEach((pos, i) => {
      ctx.strokeStyle = phys.glow;
      ctx.globalAlpha = (i / MAX_TRAIL_LENGTH) * 0.5;
      const s = player.width * (0.5 + (i / MAX_TRAIL_LENGTH) * 0.5);
      ctx.strokeRect(pos.x + (player.width - s) / 2, pos.y + (player.height - s) / 2, s, s);
    });
    ctx.globalAlpha = 1.0;

    obstaclesRef.current.forEach(obs => {
      ctx.shadowBlur = 10;
      if (obs.type === 'SPIKE') {
        ctx.strokeStyle = '#ff3e3e';
        ctx.shadowColor = '#ff3e3e';
        ctx.beginPath();
        ctx.moveTo(obs.x, obs.y + obs.height);
        ctx.lineTo(obs.x + obs.width / 2, obs.y);
        ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
        ctx.closePath();
        ctx.stroke();
      } else if (obs.type === 'BLOCK') {
        ctx.strokeStyle = '#ff9f1c';
        ctx.shadowColor = '#ff9f1c';
        ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
      } else if (obs.type === 'MATRIX') {
        ctx.strokeStyle = '#fff';
        ctx.shadowColor = '#fff';
        ctx.lineWidth = 2;
        const p = Math.sin(Date.now() / 150) * 8;
        ctx.strokeRect(obs.x - p/2, obs.y - p/2, obs.width + p, obs.height + p);
        ctx.font = '700 10px Orbitron';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText("MATRIX", obs.x + obs.width/2, obs.y - 12);
      }
    });

    ctx.save();
    ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
    ctx.rotate(player.rotation);
    ctx.strokeStyle = phys.color;
    ctx.shadowColor = phys.color;
    ctx.shadowBlur = 25;
    ctx.lineWidth = 4;

    if (player.shape === ShapeType.CUBE) {
      ctx.strokeRect(-player.width / 2, -player.height / 2, player.width, player.height);
    } else if (player.shape === ShapeType.TRIANGLE) {
      ctx.beginPath();
      ctx.moveTo(0, -player.height / 2);
      ctx.lineTo(player.width / 2, player.height / 2);
      ctx.lineTo(-player.width / 2, player.height / 2);
      ctx.closePath();
      ctx.stroke();
    } else if (player.shape === ShapeType.SPHERE) {
      ctx.beginPath(); ctx.arc(0, 0, player.width / 2, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    particlesRef.current.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 5; ctx.shadowColor = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1.0; ctx.shadowBlur = 0;
  };

  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (gameState === GameState.PLAYING) update();
    draw(ctx);
    requestRef.current = requestAnimationFrame(gameLoop);
  }, [gameState]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(gameLoop);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [gameLoop]);

  const addToApp = () => {
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 3000);
    // Logic for Farcaster/Base mini-app integration would go here
    console.log("Adding game to ecosystem...");
  };

  return (
    <div className="relative w-full h-screen flex flex-col items-center justify-center select-none overflow-hidden bg-[#020202]" onMouseDown={jump} onTouchStart={jump}>
      
      {/* HUD: Optimized for Mini Apps */}
      {gameState === GameState.PLAYING && (
        <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-black/80 to-transparent flex justify-between px-6 pt-6 items-start pointer-events-none z-10">
          <div className="flex flex-col border-l-2 border-cyan-400 pl-3">
            <span className="text-cyan-400 font-orbitron text-[10px] uppercase tracking-widest opacity-80">DIST_SYNC</span>
            <span className="text-white font-orbitron text-2xl font-bold">{score}<span className="text-xs opacity-50 ml-1">M</span></span>
          </div>
          
          <div className="flex flex-col items-center">
             <div className="flex items-center gap-2 mb-1">
                <span className="text-white/40 font-orbitron text-[9px] uppercase tracking-tighter">Velocity Limit</span>
                <span className="text-yellow-400 font-orbitron text-xs font-bold">{currentDisplaySpeed.toFixed(1)}</span>
             </div>
             <div className="w-32 h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/10">
                <div 
                  className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-pink-500 transition-all duration-300" 
                  style={{ width: `${Math.min(100, (speedRef.current / MAX_SPEED) * 100)}%` }}
                />
             </div>
          </div>

          <div className="flex flex-col items-end border-r-2 border-pink-500 pr-3">
            <span className="text-pink-500 font-orbitron text-[10px] uppercase tracking-widest opacity-80">SHAPE_ID</span>
            <span className="text-white font-orbitron text-lg font-bold">{playerRef.current.shape}</span>
          </div>
        </div>
      )}

      {/* Screen Flash */}
      {isFlashing && <div className="absolute inset-0 bg-white opacity-10 pointer-events-none z-50" />}

      {/* Game Surface */}
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="w-full h-auto max-w-[1200px]"
      />

      {/* NEW MENU: TERMINAL STYLE */}
      {gameState === GameState.MENU && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20 overflow-hidden">
          {/* Decorative background grid lines */}
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="w-full h-full bg-[linear-gradient(rgba(0,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.05)_1px,transparent_1px)] bg-[size:100px_100px]" />
          </div>

          <div className="relative z-30 flex flex-col items-center max-w-2xl px-6">
            <div className="mb-2 px-2 py-1 bg-cyan-400/10 border border-cyan-400/30 rounded text-cyan-400 font-orbitron text-[10px] tracking-[0.3em] uppercase">
              System v3.0 // Base Network // Farcaster Compatible
            </div>
            
            <h1 className="text-5xl md:text-8xl font-orbitron font-black text-white mb-6 glitch tracking-tighter text-center">
              NEON VECTOR SHIFT
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-12">
               <button 
                  onClick={(e) => { e.stopPropagation(); initGame(); }}
                  className="group relative px-8 py-5 border-2 border-cyan-400 bg-cyan-400/5 hover:bg-cyan-400 transition-all duration-300"
                >
                  <div className="flex flex-col items-start">
                    <span className="text-[10px] font-orbitron text-cyan-400 group-hover:text-black tracking-widest uppercase mb-1">Action</span>
                    <span className="text-xl font-orbitron font-bold text-white group-hover:text-black">INITIALIZE RUN</span>
                  </div>
                  <div className="absolute top-1 right-2 text-cyan-400 group-hover:text-black font-orbitron text-xs opacity-50">01</div>
                </button>

                <button 
                  onClick={(e) => { e.stopPropagation(); addToApp(); }}
                  className="group relative px-8 py-5 border-2 border-pink-600 bg-pink-600/5 hover:bg-pink-600 transition-all duration-300"
                >
                  <div className="flex flex-col items-start">
                    <span className="text-[10px] font-orbitron text-pink-500 group-hover:text-black tracking-widest uppercase mb-1">Ecosystem</span>
                    <span className="text-xl font-orbitron font-bold text-white group-hover:text-black">ADD TO APP</span>
                  </div>
                  <div className="absolute top-1 right-2 text-pink-500 group-hover:text-black font-orbitron text-xs opacity-50">02</div>
                </button>
            </div>

            <div className="flex gap-8 text-white/30 font-orbitron text-xs tracking-widest">
              <div className="flex flex-col items-center">
                <span className="uppercase text-[9px] mb-1">Grid Status</span>
                <span className="text-green-500">ONLINE</span>
              </div>
              <div className="flex flex-col items-center border-x border-white/10 px-8">
                <span className="uppercase text-[9px] mb-1">Local Highscore</span>
                <span className="text-white">{bestScore}M</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="uppercase text-[9px] mb-1">Latency</span>
                <span className="text-cyan-400">0.02ms</span>
              </div>
            </div>
          </div>

          {/* Toast Notification for Add to App */}
          {isAdded && (
            <div className="absolute bottom-12 px-6 py-3 bg-white text-black font-orbitron text-sm rounded-full animate-bounce shadow-[0_0_20px_white]">
              GAME SYNCED TO ECOSYSTEM // READY
            </div>
          )}
        </div>
      )}

      {/* GAMEOVER SCREEN: High-Polish Refresh */}
      {gameState === GameState.GAMEOVER && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#020202]/95 z-20 animate-in fade-in zoom-in-95 duration-300">
          <div className="relative p-1 bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 rounded-lg">
            <div className="bg-black px-12 py-10 rounded-lg flex flex-col items-center min-w-[320px]">
               <h2 className="text-4xl font-orbitron font-black text-pink-500 mb-2 italic">DESYNC DETECTED</h2>
               <div className="w-full h-px bg-white/10 my-6" />
               
               <div className="flex justify-center gap-10 mb-8 w-full">
                  <div className="flex flex-col items-center">
                    <span className="text-white/40 text-[10px] font-orbitron uppercase mb-1">Distance Reached</span>
                    <span className="text-white text-5xl font-orbitron font-bold tracking-tighter">{score}m</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-white/40 text-[10px] font-orbitron uppercase mb-1">Current Record</span>
                    <span className="text-cyan-400 text-5xl font-orbitron font-bold tracking-tighter">{bestScore}m</span>
                  </div>
               </div>

               <div className="bg-white/5 p-4 rounded border border-white/10 w-full mb-8">
                  <p className="text-cyan-400 font-orbitron text-xs text-center tracking-widest italic uppercase">
                    "{quote}"
                  </p>
               </div>

               <div className="grid grid-cols-1 w-full gap-3">
                  <button 
                    onClick={(e) => { e.stopPropagation(); initGame(); }}
                    className="w-full py-4 bg-white text-black font-orbitron font-bold text-lg hover:bg-cyan-400 transition-colors uppercase"
                  >
                    Resync to Grid
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setGameState(GameState.MENU); }}
                    className="w-full py-3 border border-white/20 text-white/60 font-orbitron text-sm hover:border-white hover:text-white transition-all uppercase"
                  >
                    Terminal Exit
                  </button>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer controls hint */}
      <div className="absolute bottom-6 left-0 right-0 flex justify-center pointer-events-none z-10">
        <div className="px-4 py-1.5 border border-white/10 rounded-full bg-black/40 backdrop-blur-sm">
           <p className="text-white/30 font-orbitron text-[9px] tracking-[0.2em] uppercase">
             Tap or Click to Shift Gravity // Stay in Sync
           </p>
        </div>
      </div>

    </div>
  );
};

export default App;
