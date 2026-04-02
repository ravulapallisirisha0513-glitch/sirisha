import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Trophy, RefreshCw } from 'lucide-react';

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 }; // Moving up
const GAME_SPEED = 60; // Faster speed

const TRACKS = [
  {
    title: "Neon Horizon",
    artist: "AI Synthwave",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    title: "Cybernetic Pulse",
    artist: "AI Synthwave",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    title: "Digital Dreams",
    artist: "AI Synthwave",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  }
];

export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGamePaused, setIsGamePaused] = useState(false);

  // --- Music State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const [visualizerHeights, setVisualizerHeights] = useState<number[]>(Array(12).fill(10));
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const gameLoopRef = useRef<number>();
  const directionRef = useRef(direction);

  // Keep direction ref in sync to prevent rapid reverse key presses
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  // --- Game Logic ---
  const generateFood = useCallback(() => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // Ensure food doesn't spawn on snake
      // eslint-disable-next-line no-loop-func
      const onSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    return newFood;
  }, [snake]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setFood(generateFood());
    setIsGamePaused(false);
  };

  const moveSnake = useCallback(() => {
    if (gameOver || isGamePaused) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = {
        x: head.x + directionRef.current.x,
        y: head.y + directionRef.current.y
      };

      // Check wall collision
      if (
        newHead.x < 0 ||
        newHead.x >= GRID_SIZE ||
        newHead.y < 0 ||
        newHead.y >= GRID_SIZE
      ) {
        setGameOver(true);
        return prevSnake;
      }

      // Check self collision
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameOver(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => {
          const newScore = s + 10;
          if (newScore > highScore) setHighScore(newScore);
          return newScore;
        });
        setFood(generateFood());
      } else {
        newSnake.pop(); // Remove tail if no food eaten
      }

      return newSnake;
    });
  }, [gameOver, isGamePaused, food, generateFood, highScore]);

  // Game Loop
  useEffect(() => {
    gameLoopRef.current = window.setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(gameLoopRef.current);
  }, [moveSnake]);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys and space
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && gameOver) {
        resetGame();
        return;
      }

      if (e.key === ' ' && !gameOver) {
        setIsGamePaused(p => !p);
        return;
      }

      const { x, y } = directionRef.current;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  // --- Music Logic ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isMusicPlaying) {
      audioRef.current?.play().catch(e => console.log("Audio play failed:", e));
    } else {
      audioRef.current?.pause();
    }
  }, [isMusicPlaying, currentTrackIndex]);

  // Visualizer animation
  useEffect(() => {
    let interval: number;
    if (isMusicPlaying) {
      interval = window.setInterval(() => {
        setVisualizerHeights(Array(12).fill(0).map(() => Math.random() * 80 + 20));
      }, 150);
    } else {
      setVisualizerHeights(Array(12).fill(10));
    }
    return () => clearInterval(interval);
  }, [isMusicPlaying]);

  const togglePlayPause = () => {
    setIsMusicPlaying(!isMusicPlaying);
  };

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsMusicPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsMusicPlaying(true);
  };

  const handleTrackEnded = () => {
    nextTrack();
  };

  return (
    <div className="min-h-screen bg-black text-white font-digital flex flex-col items-center justify-center p-4 relative overflow-hidden crt-flicker">
      {/* CRT Effects Overlay */}
      <div className="scanlines"></div>
      <div className="static-noise"></div>
      
      {/* Background Glitch Elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#FF00FF]/10 rounded-none blur-[50px] pointer-events-none screen-tear"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00FFFF]/10 rounded-none blur-[50px] pointer-events-none screen-tear" style={{animationDelay: '1s'}}></div>

      <div className="z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-center">
        
        {/* Left Column: Stats & Info */}
        <div className="flex flex-col gap-4 order-2 lg:order-1 w-full max-w-sm mx-auto lg:ml-auto lg:mr-0">
          <div className="bg-black border border-[#00FFFF] p-6 shadow-[0_0_15px_rgba(0,255,255,0.2)] relative screen-tear">
            <div className="absolute top-0 left-0 w-2 h-full bg-[#00FFFF]"></div>
            <h1 
              className="text-5xl font-digital glitch-text tracking-tighter mb-2 text-[#00FFFF] uppercase drop-shadow-[0_0_5px_rgba(0,255,255,1)] ml-4"
              data-text="SYS.SNAKE_PROTOCOL"
            >
              SYS.SNAKE_PROTOCOL
            </h1>
            <p className="text-[#FF00FF] text-sm mb-6 ml-4 uppercase tracking-widest animate-pulse">WARNING: DATA CORRUPTION IMMINENT.</p>
            
            <div className="space-y-4 ml-4">
              <div className="flex items-center justify-between bg-black p-3 border border-[#FF00FF] relative">
                <div className="absolute -top-2 -right-2 w-4 h-4 bg-[#FF00FF]"></div>
                <span className="text-[#FF00FF] uppercase text-xs font-bold tracking-widest">DATA_YIELD</span>
                <span className="text-3xl font-digital text-[#00FFFF] drop-shadow-[0_0_8px_rgba(0,255,255,1)]">{score}</span>
              </div>
              <div className="flex items-center justify-between bg-black p-3 border border-[#00FFFF] relative">
                <div className="absolute -bottom-2 -left-2 w-4 h-4 bg-[#00FFFF]"></div>
                <span className="text-[#00FFFF] uppercase text-xs font-bold tracking-widest flex items-center gap-2">
                  <Trophy size={16} className="text-[#FF00FF] drop-shadow-[0_0_8px_rgba(255,0,255,1)]" /> PEAK_ANOMALY
                </span>
                <span className="text-3xl font-digital text-[#FF00FF] drop-shadow-[0_0_8px_rgba(255,0,255,1)]">{highScore}</span>
              </div>
            </div>

            <div className="mt-6 text-xs text-[#00FFFF] space-y-2 ml-4 uppercase tracking-widest opacity-70">
              <p><kbd className="bg-[#00FFFF] text-black px-2 py-1 font-bold">WASD</kbd> / <kbd className="bg-[#00FFFF] text-black px-2 py-1 font-bold">ARROWS</kbd> : OVERRIDE_VECTOR</p>
              <p><kbd className="bg-[#FF00FF] text-black px-2 py-1 font-bold">SPACE</kbd> : HALT_EXECUTION</p>
            </div>
          </div>
        </div>

        {/* Center Column: Game Board */}
        <div className="order-1 lg:order-2 flex justify-center">
          <div className="relative bg-black p-2 border-2 border-[#FF00FF] shadow-[0_0_20px_rgba(255,0,255,0.3)] screen-tear" style={{animationDelay: '2s'}}>
            <div 
              className="bg-black border border-[#00FFFF] relative overflow-hidden"
              style={{ 
                width: `${GRID_SIZE * 20}px`, 
                height: `${GRID_SIZE * 20}px`,
                boxShadow: 'inset 0 0 30px rgba(0,255,255,0.2)'
              }}
            >
              {/* Grid Lines */}
              <div className="absolute inset-0 opacity-20" style={{
                backgroundImage: 'linear-gradient(#00FFFF 1px, transparent 1px), linear-gradient(90deg, #00FFFF 1px, transparent 1px)',
                backgroundSize: '20px 20px'
              }}></div>

              {/* Food */}
              <div 
                className="absolute bg-[#FF00FF] shadow-[0_0_15px_rgba(255,0,255,1)] animate-pulse"
                style={{
                  width: '20px',
                  height: '20px',
                  left: `${food.x * 20}px`,
                  top: `${food.y * 20}px`,
                  transform: 'scale(0.8)'
                }}
              />

              {/* Snake */}
              {snake.map((segment, index) => {
                const isHead = index === 0;
                const opacity = Math.max(0.2, 1 - (index / snake.length));
                const glowIntensity = Math.max(2, 20 - index * 2);
                const scale = Math.max(0.4, 1 - (index * 0.03));

                return (
                  <div
                    key={`${segment.x}-${segment.y}-${index}`}
                    className={`absolute transition-all duration-75 ${isHead ? 'bg-[#FF00FF] z-10' : 'bg-[#00FFFF]'}`}
                    style={{
                      width: '20px',
                      height: '20px',
                      left: `${segment.x * 20}px`,
                      top: `${segment.y * 20}px`,
                      opacity: isHead ? 1 : opacity,
                      boxShadow: isHead 
                        ? '0 0 20px rgba(255,0,255,1)' 
                        : `0 0 ${glowIntensity}px rgba(0,255,255,${opacity})`,
                      transform: `scale(${isHead ? 1 : scale})`
                    }}
                  />
                );
              })}

              {/* Overlays */}
              {gameOver && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20">
                  <h2 
                    className="text-6xl font-digital glitch-text text-[#FF00FF] mb-4 tracking-widest uppercase drop-shadow-[0_0_15px_rgba(255,0,255,1)]"
                    data-text="SYSTEM_FAILURE"
                  >
                    SYSTEM_FAILURE
                  </h2>
                  <p className="text-[#00FFFF] mb-6 font-digital text-2xl drop-shadow-[0_0_8px_rgba(0,255,255,1)]">FINAL_YIELD: {score}</p>
                  <button 
                    onClick={resetGame}
                    className="flex items-center gap-2 px-6 py-3 bg-black border-2 border-[#00FFFF] text-[#00FFFF] hover:bg-[#00FFFF] hover:text-black transition-all uppercase text-sm font-bold tracking-widest"
                  >
                    <RefreshCw size={18} /> REBOOT_SEQUENCE
                  </button>
                </div>
              )}

              {isGamePaused && !gameOver && (
                <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
                  <h2 
                    className="text-6xl font-digital glitch-text text-[#00FFFF] tracking-widest uppercase drop-shadow-[0_0_15px_rgba(0,255,255,1)]"
                    data-text="EXECUTION_HALTED"
                  >
                    EXECUTION_HALTED
                  </h2>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Music Player */}
        <div className="order-3 flex flex-col gap-4 w-full max-w-sm mx-auto lg:mr-auto lg:ml-0">
          <div className="bg-black border border-[#FF00FF] p-6 shadow-[0_0_15px_rgba(255,0,255,0.2)] relative screen-tear" style={{animationDelay: '0.5s'}}>
            <div className="absolute top-0 right-0 w-2 h-full bg-[#FF00FF]"></div>
            <h2 className="text-sm font-bold text-[#00FFFF] uppercase tracking-widest mb-6 mr-4">AUDIO_STREAM // CORRUPTED</h2>
            
            {/* Track Info */}
            <div className="mb-8 text-center mr-4">
              <div className="w-full h-32 bg-black border border-[#00FFFF] mb-4 flex items-center justify-center relative overflow-hidden">
                {/* Visualizer fake effect */}
                <div className="absolute inset-0 flex items-end justify-center gap-1 p-4 opacity-80">
                  {visualizerHeights.map((height, i) => (
                    <div 
                      key={i} 
                      className="w-3 bg-[#00FFFF] transition-all duration-150"
                      style={{ 
                        height: `${height}%`,
                        boxShadow: '0 0 10px rgba(0,255,255,0.8)'
                      }}
                    ></div>
                  ))}
                </div>
                {isMusicPlaying && (
                  <div className="absolute inset-0 bg-gradient-to-t from-[#FF00FF]/30 to-transparent mix-blend-overlay"></div>
                )}
                {/* Scanline overlay for visualizer */}
                <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.5)_50%)] bg-[length:100%_4px] pointer-events-none"></div>
              </div>
              <h3 className="text-2xl font-digital text-white truncate drop-shadow-[0_0_5px_rgba(255,255,255,0.8)]">{TRACKS[currentTrackIndex].title}</h3>
              <p className="text-[#FF00FF] text-sm uppercase tracking-widest">{TRACKS[currentTrackIndex].artist}</p>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4 mb-6 mr-4">
              <button 
                onClick={prevTrack}
                className="p-3 text-[#00FFFF] hover:bg-[#00FFFF] hover:text-black transition-colors border border-transparent hover:border-[#00FFFF]"
              >
                <SkipBack size={24} />
              </button>
              <button 
                onClick={togglePlayPause}
                className="p-4 bg-black border-2 border-[#FF00FF] text-[#FF00FF] hover:bg-[#FF00FF] hover:text-black shadow-[0_0_15px_rgba(255,0,255,0.6)] transition-all"
              >
                {isMusicPlaying ? (
                  <Pause size={28} fill="currentColor" />
                ) : (
                  <Play size={28} fill="currentColor" className="ml-1" />
                )}
              </button>
              <button 
                onClick={nextTrack}
                className="p-3 text-[#00FFFF] hover:bg-[#00FFFF] hover:text-black transition-colors border border-transparent hover:border-[#00FFFF]"
              >
                <SkipForward size={24} />
              </button>
            </div>

            {/* Volume */}
            <div className="flex items-center gap-3 text-[#00FFFF] mr-4">
              <button onClick={() => setIsMuted(!isMuted)} className="hover:text-white transition-colors">
                {isMuted || volume === 0 ? (
                  <VolumeX size={20} className="drop-shadow-[0_0_8px_rgba(0,255,255,0.8)]" />
                ) : (
                  <Volume2 size={20} className="drop-shadow-[0_0_8px_rgba(0,255,255,0.8)]" />
                )}
              </button>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.01" 
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setVolume(parseFloat(e.target.value));
                  if (isMuted) setIsMuted(false);
                }}
                className="w-full h-1 bg-black border border-[#00FFFF] appearance-none cursor-pointer accent-[#FF00FF]"
              />
            </div>
          </div>
        </div>
      </div>

      <audio 
        ref={audioRef}
        src={TRACKS[currentTrackIndex].url}
        onEnded={handleTrackEnded}
      />
    </div>
  );
}
