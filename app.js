const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const stageVal = document.getElementById("stage-val");
const scoreVal = document.getElementById("score-val");
const streakVal = document.getElementById("streak-val");
const livesVal = document.getElementById("lives-val");
const statusText = document.getElementById("status-text");
const resetBtn = document.getElementById("reset-btn");
const STAGE_1_DROP_SPEED = 1.15;
const STAGE_1_SPAWN_INTERVAL = 135;
const STREAK_MILESTONE_STEP = 5;
const STREAK_MILESONE_BONUS = 250;
const muteBtn = document.getElementById("mute-btn");
const BEAT_SCALE_HZ = [261.65,293.65, 329.65,392,440,523.25,587.35,659.25,784,880];
const fxBtn = document.getElementById("fx-btn");
const STAGE_2_SCORE_THRESHOLD = 1200;
const STAGE_2_DROP_SPEED = 1.55;
const STAGE_2_SPAWN_INTERVAL = 105;
const STAGE_2_HAZARD_CHANCE = 0.30; 
const STAGE_3_SCORE_THRESHOLD = 2800;
const STAGE_3_DROP_SPEED = 1.95;
const STAGE_3_SPAWN_INTERVAL = 82;
const STAGE_3_HAZARD_CHANCE = 0.35;
const bestVal = document.getElementById("best-val");
const ENDLESS_SCORE_THRESHOLD = 4600;
const ENDLESS_MAX_DROP_SPEED = 2.45;
const ENDLESS_MIN_SPAWN_INTERVAL = 54;
const ENDLESS_MAX_HAZARD_CHANCE = 0.45;
const BEST_SCORE_STORAGE_KEY = "neon_rhythm_catcher_best_score";
const pauseBtn = document.getElementById("pause-btn");
const MAX_LIVES = 3;
const HEALTH_ORB_CHANCE = 0.08;
const HEALTH_ORB_FULL_BONUS = 50;
const audio = {
    ctx: null,
    muted: false,
};
const keys = { left: false, right: false};
let state = {};
let effectsEnabled = true;
let bestScore = loadBestScore();
function initGame(){
    state = {
        stage: 1,
        endless: false,
        score: 0,
        streak: 0,
        lives:3,
        paused: false,
        gameOver: false,
        spawnTimer: STAGE_1_SPAWN_INTERVAL - 25,
        spawnInterval: STAGE_1_SPAWN_INTERVAL,
        catcher: {
            x: canvas.width /2,
            y: canvas.height - 44,
            w: 104,
            h: 16,
            speed: 8,
            scaleX: 1,
            scaleY: 1,
            hitFlash:0
        },
        rail:{
            glow: 0,
            pulseX: canvas.width/2,
            color: "#00f5d4"
        },
        items: [],
        particles: [],
        shockwaves: [],
        popups: []
    };
    statusText.textContent = "Move with Mouse, Touch, or Left/Right Arrows. Catch beats and dodge spikes.";
    updatePauseUi();
    updateHud();
}
function updateHud(){
    stageVal.textContent = state.endless ? "ENDLESS" : state.stage;
    scoreVal.textContent = state.score;
    if (bestVal) bestVal.textContent = bestScore;
    streakVal.textContent = state.streak;
    livesVal.textContent = state.lives;
}
function spawnItem(){
    const margin = 44;
    const x = margin + Math.random() * (canvas.width - margin * 2);
    const type = pickItemType();
    const isHazard = type === "hazard";
    state.items.push({
        x,
        y: -18,
        r: isHazard ? 14: 12,
        vy: getCurrentDropSpeed(),
        type: isHazard ? "hazard" : "beat"
    });
}
function clampCatcher(){
    const halfW = state.catcher.w /2;
    if (state.catcher.x < halfW + 12) state.catcher.x = halfW + 12;
    if (state.catcher.x > canvas.width - halfW -12) state.catcher.x =  canvas.width - halfW - 12;
}
function update(){
    if (state.gameOver || state.paused) return;
    const c=state.catcher;
    if (keys.left) state.catcher.x -= state.catcher.speed;
    if (keys.right) state.catcher.x += state.catcher.speed;
    clampCatcher();
    if (effectsEnabled){
        c.scaleX += (1-c.scaleX)*0.18;
        c.scaleY += (1-c.scaleY)*0.18;
        c.hitFlash = Math.max(0,c.hitFlash - 0.08);
        state.rail.glow = Math.max(0,state.rail.glow - 0.045);
        updateParticles();
        updateShockwaves();
        updatePopups();
    } else{
        c.scaleX = 1;
        c.scaleY = 1;
        c.hitFlash = 0;
        state.rail.glow = 0;
    }
    if (state.endless){
        state.spawnInterval = getCurrentSpawnInterval();
    }
    state.spawnTimer++;
    if (state.spawnTimer >= state.spawnInterval){
        state.spawnTimer = 0;
        spawnItem();
    }
    const cLeft = c.x - c.w /2;
    const cRight = c.x + c.w /2;
    const cTop = c.y - c.h /2;
    const cBottom = c.y + c.h /2;
    const currentSpeed = getCurrentDropSpeed();
    for (let i = state.items.length -1; i>=0; i--){
        const item = state.items[i];
        if (state.endless && item.vy < currentSpeed){
            item.vy = Math.min(currentSpeed, item.vy + 0.02);
        }
        item.y += item.vy;
        const hitX = item.x + item.r > cLeft && item.x - item.r < cRight;
        const hitY = item.y + item.r > cTop && item.y -item.r <cBottom;
        if (hitX && hitY){
            if (item.type === "beat"){
                state.streak +=1;
                state.score += 100;
                saveBestScoreIfHigher(state.score);
                triggerCatcherJuice("beat",item.x);
                spawnBurstParticles("beat",item.x,cTop);
                spawnShockwave("beat",item.x,c.y);
                if (state.streak % STREAK_MILESTONE_STEP === 0){
                    playBeatCatchSound(state.streak);
                    playMilestoneSound();
                    triggerStreakMilestone(item.x, cTop);
                    saveBestScoreIfHigher(state.score);
                } else {
                    playBeatCatchSound(state.streak);
                    spawnPopup("+100", item.x, cTop - 10, "#00f5d4",false);
                }
                checkStageProgression();
            } else if(item.type === "health"){
                playHealthPickupSound();
                triggerCatcherJuice("health", item.x);
                spawnBurstParticles("health",item.x,cTop);
                spawnShockwave("health",item.x, c.y);
                if (state.lives < MAX_LIVES){
                    state.lives = Math.min(MAX_LIVES, state.lives + 1);
                    spawnPopup("+1 LIFE", item.x,cTop - 12, "#22c55e",false);
                    statusText.textContent = `Health orb caught! Lives restored to ${state.lives}/${MAX_LIVES}`;
                } else {
                    state.score += HEALTH_ORB_FULL_BONUS;
                    saveBestScoreIfHigher(state.score);
                    spawnPopup(`+${HEALTH_ORB_FULL_BONUS}`,item.x,cTop-12, "#22c55e", false);
                    statusText.textContent = `Lives already at max (${MAX_LIVES})! +${HEALTH_ORB_FULL_BONUS} bonus points`;
                    checkStageProgression();
                }
            } else {
                const hadMilestone = state.streak >= STREAK_MILESTONE_STEP;
                state.streak = 0;
                state.lives -=1;
                playHazardHitSound();
                triggerCatcherJuice("hazard",item.x);
                spawnBurstParticles("hazard",item.x,cTop);
                spawnShockwave("hazard",item.x,c.y);
                spawnPopup("-1 LIFE", item.x,cTop-12, "#ff4d6d", false);
                if (state.lives <=0){
                    state.lives = 0;
                    state.gameOver = true;
                    updatePauseUi();
                    const isNewBest = saveBestScoreIfHigher(state.score);
                    statusText.textContent = isNewBest ? `Game over! NEW BEST: ${state.score}! Press R or click RESET to play again.`:`Game Over! Final Score: ${state.score} (Best: ${bestScore}). Press R or click RESET to play again.`;
                } else if (hadMilestone){
                    statusText.textContent = "Streak broken! Catch 5 beats in a row for the next milestone."
                }
            }
            state.items.splice(i,1);
            updateHud();
            continue;
        }
        if (item.y - item.r > canvas.height){
            if (item.type === "beat"){
                if (state.streak > 0){
                    playBeatMissSound();
                }
                state.streak = 0;
                updateHud();
            }
            state.items.splice(i,1);
        }
    }
}
function draw(){
    ctx.clearRect(0,0, canvas.width, canvas.height);
    drawRailAndGlow();
    if (effectsEnabled) drawShockwaves();
    for (const item of state.items){
        if (item.type === "beat"){
            ctx.fillStyle = "#00f5d4";
            ctx.beginPath();
            ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2);
            ctx.fill();
        } else if (item.type === "health"){
            ctx.save();
            if (effectsEnabled){
                ctx.shadowColor = "#22c55e";
                ctx.shadowBlur = 12;
            }
            ctx.fillStyle = "#22c55e";
            ctx.beginPath();
            ctx.arc(item.x,item.y,item.r,0,Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = "#bbf7d0";
            ctx.beginPath();
            ctx.arc(item.x,item.y,item.r * 0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else {
            ctx.fillStyle = "#ff4d6d";
            ctx.beginPath();
            ctx.moveTo(item.x, item.y - item.r);
            ctx.lineTo(item.x + item.r, item.y);
            ctx.lineTo(item.x, item.y + item.r);
            ctx.lineTo(item.x - item.r, item.y);
            ctx.closePath();
            ctx.fill();
        }
    }
    drawCatcher();
    if (effectsEnabled){
        drawParticles();
        drawPopups();
    }
    if (state.paused && !state.gameOver){
        ctx.fillStyle = "rgba(11,14,23,0.7)";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 28px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("PAUSED", canvas.width/2, canvas.height/2-12);
        ctx.fillStyle = "#00f5d4";
        ctx.font = "16px sans-serif";
        ctx.fillText("Press P or Click RESUME to Continue", canvas.width/2, canvas.height/2 + 20);
    }
    if (state.gameOver){
        ctx.fillStyle = "rgba(11,14,23,0.72)";
        ctx.fillRect(0,0,canvas.width, canvas.height);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 28px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("RUN OVER", canvas.width/2, canvas.height/2-12);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "16px sans-serif";
        ctx.fillText(`Final Score: ${state.score} | Best: ${bestScore} | Press R to Restart`, canvas.width/2, canvas.height/2+20);
    }
}
function triggerCatcherJuice(type,contactX){
    if (!effectsEnabled) return;
    const c = state.catcher;
    if (type === "beat"){
        c.scaleX = 1.24;
        c.scaleY = 0.78;
        c.hitFlash = 0;
        state.rail.color = "#00f5d4";
    } else if (type === "health"){
        c.scaleX = 1.18;
        c.scaleY = 0.84;
        c.hitFlash = 0;
        state.rail.color = "#22c55e";
    } else {
        c.scaleX = 0.8;
        c.scaleY = 1.26;
        c.hitFlash = 1;
        state.rail.color = "#ff4d6d";
    }
    state.rail.glow = 1;
    state.rail.pulseX = contactX;
}
function drawCatcher(){
    const c = state.catcher;
    const drawW = c.w * c.scaleX;
    const drawH = c.h * c.scaleY;
    ctx.save();
    ctx.shadowColor = c.hitFlash > 0.1 ? "#ff4d6d" : "#00f5d4";
    ctx.shadowBlur = 12 + state.rail.glow * 10;
    ctx.fillStyle = c.hitFlash > 0.1 ? "#ff4d6d" : "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(c.x - drawW/2, c.y - drawH /2, drawW, drawH,8);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = c.hitFlash > 0.1 ? "#ffe4e6" : "#e0f2fe";
    ctx.beginPath();
    ctx.roundRect(c.x - drawW * 0.35, c.y - drawH * 0.2, drawW * 0.7, drawH * 0.4,4);
    ctx.fill();
    ctx.restore();
}
function drawRailAndGlow(){
    const c = state.catcher;
    const railY = c.y;
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20,railY);
    ctx.lineTo(canvas.width - 20, railY);
    ctx.stroke();
    const ambientGrad = ctx.createLinearGradient(c.x - 95, railY, c.x + 95, railY);
    ambientGrad.addColorStop(0,"rgba(56,189,248,0)");
    ambientGrad.addColorStop(0.5,"rgba(56,189,248,0.45)");
    ambientGrad.addColorStop(1, "rgba(56,189,248,0)");
    ctx.strokeStyle = ambientGrad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(Math.max(20,c.x - 95), railY);
    ctx.lineTo(Math.min(canvas.width - 20, c.x+ 95),railY);
    ctx.stroke();
    if (effectsEnabled && state.rail.glow> 0.01){
        const g=state.rail.glow;
        const px = state.rail.pulseX;
        const radius = 70 + (1-g) *90;
        ctx.save();
        ctx.globalAlpha = g * 0.65;
        const radial = ctx.createRadialGradient(px,railY,4,px,railY,radius);
        radial.addColorStop(0,state.rail.color);
        radial.addColorStop(1,"rgba(0,0,0,0)");
        ctx.fillStyle = radial;
        ctx.beginPath();
        ctx.arc(px,railY,radius,0,Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = g * 0.9;
        ctx.strokeStyle = state.rail.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(Math.max(20,px-radius),railY);
        ctx.lineTo(Math.min(canvas.width - 20, px+radius),railY);
        ctx.stroke();
        ctx.restore();
    }
}
function spawnBurstParticles(type,x,y){
    if (!effectsEnabled) return;
    const isBeat = type === "beat";
    const isHealth = type === "health";
    const isPositive = isBeat || isHealth;
    const count = isBeat ? 14 : 18;
    const palette = isHealth ? ["#22c55e", "#4ade80", "#bbf7d0"]: ( isBeat ? ["#00f5d4", "#38bdf8", "#e0f2fe"] : ["#ff4d6d", "#fb7185", "#fda4af"]);
    for (let i =0; i<count; i++){
        const angle = isPositive ? -Math.PI * (0.1 + Math.random()*0.75) : Math.random()*Math.PI * 2;
        const speed = (isPositive ? 1.8:2.2) + Math.random() * 3.4;
        state.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) *speed,
            size: (isPositive ? 2.5 : 3.2) + Math.random() *2.4,
            life: 1,
            decay: 0.03 + Math.random() * 0.02,
            gravity: isPositive ? 0.06 : 0.1,
            color: palette[Math.floor(Math.random()*palette.length)],
            shape: isPositive ? "circle" : "diamond"
        });
    }
}
function updateParticles(){
    for (let i = state.particles.length - 1; i >= 0;i--){
        const p = state.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.95;
        p.life -= p.decay;
        if (p.life <= 0){
            state.particles.splice(i,1);
        }
    }
}
function drawParticles(){
    if (state.particles.length === 0) return;
    ctx.save();
    for (const p of state.particles){
        const r = Math.max(0.5,p.size * p.life);
        ctx.globalAlpha = Math.max(0,p.life);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        if (p.shape === "circle"){
            ctx.arc(p.x,p.y,r,0,Math.PI * 2);
        } else{
            ctx.moveTo(p.x,p.y - r * 1.3);
            ctx.lineTo(p.x + r * 1.3, p.y);
            ctx.lineTo(p.x,p.y + r * 1.3);
            ctx.lineTo(p.x - r * 1.3,p.y);
            ctx.closePath();
        }
        ctx.fill();
    }
    ctx.restore();
}
function spawnShockwave(type,x,y){
    if (!effectsEnabled) return;
    const isBeat = type === "beat";
    const isHealth = type === "health";
    state.shockwaves.push({
        x,
        y,
        radius: isBeat ? 8:10,
        maxRadius: isBeat ? 54 : 68,
        expandSpeed : isBeat ? 2.4 : 3,
        lineWidth: isBeat ? 3 : 3.5,
        life: 1,
        decay: isBeat ? 0.04 : 0.035,
        color: isHealth ? "#22c55e" : (isBeat ? "#00f5d4" : "#ff4d6d")
    });
}
function updateShockwaves(){
    for (let i = state.shockwaves.length - 1; i>=0; i--){
        const sw = state.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * 0.14 + sw.expandSpeed * 0.35;
        sw.life -= sw.decay;
        if (sw.life <= 0 || sw.radius >= sw.maxRadius){
            state.shockwaves.splice(i,1);
        }
    }
}
function drawShockwaves(){
    if (state.shockwaves.length === 0) return;
    ctx.save();
    for (const sw of state.shockwaves){
        const alpha = Math.max(0,sw.life);
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = sw.color;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 10;
        ctx.lineWidth = Math.max(0.8,sw.lineWidth*alpha);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius,0,Math.PI*2);
        ctx.stroke();  
    }
    ctx.restore();
}
function spawnPopup(text,x,y,color = "#00f5d4", isMilestone = false){
    if (!effectsEnabled) return;
    state.popups.push({
        text,
        x,
        y,
        vy: isMilestone ? -1.4 : -1.1,
        life: 1,
        decay: isMilestone ? 0.02: 0.025,
        color,
        fontSize: isMilestone ? 18 : 14
    });
}
function updatePopups(){
    for (let i = state.popups.length - 1; i>=0;i--){
        const pop = state.popups[i];
        pop.y += pop.vy;
        pop.vy *= 0.95;
        pop.life -= pop.decay;
        if (pop.life <=0){
            state.popups.splice(i, 1);
        }
    }
}
function drawPopups(){
    if (state.popups.length === 0) return;
    ctx.save();
    ctx.textAlign = "center";
    for (const pop of state.popups){
        ctx.globalAlpha = Math.max(0,pop.life);
        ctx.font = `bold ${pop.fontSize}px sans-serif`;
        ctx.shadowColor = pop.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
}
function triggerStreakMilestone(x,y){
    state.score += STREAK_MILESONE_BONUS;
    if (!effectsEnabled) return;
    state.rail.color = "#facc15";
    state.rail.glow = 1;
    for (let i = 0; i<16;i++){
        const angle = -Math.PI * (0.1 + Math.random() * 0.85);
        const speed = 2.4 + Math.random() * 3.8;
        state.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 3 + Math.random() * 2.5,
            life: 1,
            decay: 0.025 + Math.random() * 0.015,
            gravity: 0.05,
            color: i % 2 === 0 ? "#facc15" : "#fef08a",
            shape: "diamond"
        });
    }
    state.shockwaves.push({
        x,
        y: state.catcher.y,
        radius: 14,
        maxRadius: 96,
        expandSpeed: 3.4,
        lineWidth: 3.5,
        life: 1,
        decay: 0.03,
        color: "#facc15"
    });
    spawnPopup(`STREAK x${state.streak}! +${STREAK_MILESONE_BONUS}`, x, y-24, "#facc15", true);
    statusText.textContent = `Milestone! ${state.streak}-beat streak (+${STREAK_MILESONE_BONUS} bonus points)!`;
}
function ensureAudioContext(){
    if (audio.muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audio.ctx){
        audio.ctx = new AudioCtx();
    }
    if (audio.ctx.state === "suspended"){
        audio.ctx.resume().catch(() => {});
    }
    return audio.ctx;
}
function playTone(freq,duration,type = "sine",gainPeak = 0.12, delay = 0, slideToFreq = null){
    const actx = ensureAudioContext();
    if (!actx) return;
    const now = actx.currentTime + delay;
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    osc.type =  type;
    osc.frequency.setValueAtTime(freq,now);
    if (slideToFreq){
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq),now+duration);
    }
    gain.gain.setValueAtTime(0.001,now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(actx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
}
function playBeatCatchSound(streak){
    const idx = Math.min(Math.max(0,(streak || 1) -1), BEAT_SCALE_HZ.length - 1);
    const freq = BEAT_SCALE_HZ[idx];
    playTone(freq,0.14,"triangle",0.13,0, freq * 1.04);
}
function playMilestoneSound(){
    playTone(587.33, 0.16, "sine", 0.14,0);
    playTone(880,0.24,"triangle",0.15,0.07);
}
function playHazardHitSound(){
    playTone(150,0.22,"sawtooth",0.14,0,62);
    playTone(95,0.24,"square",0.07,0.02,48);
}
function playBeatMissSound(){
    playTone(190,0.12,"sine",0.06,0,125);
}
function updateMuteUi(){
    if (!muteBtn) return;
    muteBtn.textContent = audio.muted ? "UNMUTE [M]" : "MUTE [M]";
    muteBtn.setAttribute("aria-pressed", String(audio.muted));
}
function toggleMute(){
    audio.muted = !audio.muted;
    if (!audio.muted){
        ensureAudioContext();
        playTone(523.25,0.09,"sine",0.09);
    }
    updateMuteUi();
}
function updateFxUi(){
    if (!fxBtn) return;
    fxBtn.textContent = effectsEnabled ? "FX ON [V]" : "FX OFF [V]";
    fxBtn.setAttribute("aria-pressed", String(!effectsEnabled));
}
function toggleEffects(){
    effectsEnabled = !effectsEnabled;
    if (!effectsEnabled && state.catcher){
        state.catcher.scaleX = 1;
        state.catcher.scaleY = 1;
        state.catcher.hitFlash = 0;
        state.rail.glow = 0;
        state.particles = [];
        state.shockwaves = [];
        state.popups = [];
    }
    updateFxUi();
}
function getCurrentDropSpeed(){
    if (state.endless){
        const t = getEndlessProgress();
        return STAGE_3_DROP_SPEED + (ENDLESS_MAX_DROP_SPEED - STAGE_3_DROP_SPEED) * t;
    }
    if (state.stage >=3) return STAGE_3_DROP_SPEED;
    if (state.stage >=2) return STAGE_2_DROP_SPEED;
    return STAGE_1_DROP_SPEED;
}
function getCurrentSpawnInterval(){
    if (state.endless){
        const t = getEndlessProgress();
        return Math.round(STAGE_3_SPAWN_INTERVAL - (STAGE_3_SPAWN_INTERVAL - ENDLESS_MIN_SPAWN_INTERVAL)*t);
    }
    if (state.stage >= 3) return STAGE_3_SPAWN_INTERVAL;
    if (state.stage >= 2) return STAGE_2_SPAWN_INTERVAL;
    return STAGE_1_SPAWN_INTERVAL;
}
function getCurrentHazardChance(){
    if (state.endless){
        const t = getEndlessProgress();
        return STAGE_3_HAZARD_CHANCE + (ENDLESS_MAX_HAZARD_CHANCE - STAGE_3_HAZARD_CHANCE) *t;
    }
    if (state.stage >=3) return STAGE_3_HAZARD_CHANCE;
    if (state.stage >=2) return STAGE_2_HAZARD_CHANCE;
    return 0.24;
}
function checkStageProgression(){
    if (state.stage === 1 && state.score >= STAGE_2_SCORE_THRESHOLD){
        state.stage = 2;
        state.spawnInterval = getCurrentSpawnInterval();
        state.spawnTimer = Math.min(state.spawnTimer, state.spawnInterval - 15);
        for (const item of state.items){
            item.vy = Math.max(item.vy, STAGE_2_DROP_SPEED);
        }
        playStageUpSound();
        statusText.textContent = "STAGE 2! Beats drop faster and spawns tighten up-keep your streak alive!";
        if (effectsEnabled){
            state.rail.color = "#38bdf8";
            state.rail.glow = 1;
            state.rail.pulseX = state.catcher.x;
            spawnShockwave("beat", state.catcher.x, state.catcher.y);
            spawnPopup("STAGE 2!", state.catcher.x, state.catcher.y - 28, "#38bdf8", true);
        }
        updateHud();
    } else if (state.stage === 2 && state.score >= STAGE_3_SCORE_THRESHOLD){
        state.stage = 3;
        state.spawnInterval = getCurrentSpawnInterval();
        state.spawnTimer = Math.min(state.spawnTimer, state.spawnInterval - 12);
        for (const item of state.items){
            item.vy = Math.max(item.vy, STAGE_3_DROP_SPEED);
        }
        playStage3Sound();
        statusText.textContent = "STAGE 3! Maximum overdrive watch out for denser spikes!";
        if (effectsEnabled){
            state.rail.color = "#c084fc";
            state.rail.glow = 1;
            state.rail.pulseX = state.catcher.x;
            spawnShockwave("beat", state.catcher.x, state.catcher.y);
            spawnPopup("STAGE 3!", state.catcher.x, state.catcher.y - 28, "#c084fc", true);
        }
        updateHud();
    } else if (state.stage >=3 && !state.endless && state.score >= ENDLESS_SCORE_THRESHOLD){
        state.endless = true;
        state.spawnInterval = getCurrentSpawnInterval();
        state.spawnTimer = Math.min(state.spawnTimer, state.spawnInterval - 10);
        playEndlessSound();
        statusText.textContent = "ENDLESS MODE! Give ur best and aim for your high score!";
        if (effectsEnabled){
            state.rail.color = "#f472b6";
            state.rail.glow = 1;
            state.rail.pulseX = state.catcher.x;
            spawnShockwave("beat", state.catcher.x, state.catcher.y);
            spawnPopup("ENDLESS MODE!", state.catcher.x, state.catcher.y - 28, "#f472b6", true);
        }
        updateHud();
    }
}
function playStageUpSound(){
    playTone(440,0.12,"triangle", 0.13,0);
    playTone(554.37,0.12,"triangle",0.13,0.07);
    playTone(659.25,0.22,"sine",0.15,0.14);
}
function playStage3Sound(){
    playTone(523.25,0.11,"triangle",0.13,0);
    playTone(659.25,0.11,"triangle",0.13,0.06);
    playTone(784,0.11,"triangle",0.14,0.12);
    playTone(1046.50,0.25,"sine",0.16,0.18);
}
function loadBestScore(){
    try{
        const raw = localStorage.getItem(BEST_SCORE_STORAGE_KEY);
        const parsed = Number(raw);
        return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed):0;
    } catch (_){
        return 0;
    }
}
function saveBestScoreIfHigher(score){
    if (score > bestScore) {
        bestScore = score;
        try{
            localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(bestScore));
        } catch (_) {}
        return true;
    }
    return false;
}
function getEndlessProgress(){
    if (!state.endless) return 0;
    const extraPoints = Math.max(0, state.score - ENDLESS_SCORE_THRESHOLD);
    return Math.min(1, extraPoints/5000);
}
function playEndlessSound(){
    playTone(587.33, 0.10, "triangle", 0.14,0);
    playTone(740,0.10,"triangle",0.14,0.06);
    playTone(880,0.10,"triangle",0.15,0.12);
    playTone(1174.66,0.28,"sine",0.17,0.18);
}
function updatePauseUi(){
    if (!pauseBtn) return;
    const isPaused = Boolean(state.paused);
    pauseBtn.textContent = isPaused ? "RESUME [P]" : "PAUSE [P]";
    pauseBtn.setAttribute("aria-pressed", String(isPaused));
    pauseBtn.disabled = Boolean(state.gameOver);
}
function togglePause(){
    if (state.gameOver) return;
    state.paused = !state.paused;
    if (state.paused){
        keys.left = false;
        keys.right = false;
        statusText.textContent = "Paused. Press P or click RESUME to continue";
    } else{
        statusText.textContent = "Resumed! Catch beats and dodge spikes";
    }
    updatePauseUi();
}
function pickItemType(){
    if (state.lives < MAX_LIVES && Math.random() <HEALTH_ORB_CHANCE){
        return "health";
    }
    return Math.random() <getCurrentHazardChance() ? "hazard" : "beat";
}
function setCatcherFromClientX(clientX){
    if (state.gameOver || state.paused) return;
    const rect = canvas.getBoundingClientRect();
    state.catcher.x = ((clientX - rect.left)/rect.width) * canvas.width;
    clampCatcher();
}
canvas.addEventListener("mousemove",(e)=>{
    setCatcherFromClientX(e.clientX);
});
canvas.addEventListener("touchmove",(e)=>{
    e.preventDefault();
    if (e.touches.length > 0){
        setCatcherFromClientX(e.touches[0].clientX);
    }
},{passive: false});
document.addEventListener("keydown",(e)=>{
    const key = e.key.toLowerCase();
    if (key === "arrowleft" || key === "a") keys.left = true;
    if (key === "arrowright" || key === "d") keys.right = true;
    if (key === "v") toggleEffects();
    if (key === "m") toggleMute();
    if (key === "r") initGame();
    if (key === "p") togglePause();
});
document.addEventListener("keyup",(e)=>{
    const key = e.key.toLowerCase();
    if (key === "arrowleft" || key === "a") keys.left = false;
    if (key === "arrowright" || key === "d") keys.right = false;
});
if (fxBtn){
    fxBtn.addEventListener("click", toggleEffects);
}
if (muteBtn){
    muteBtn.addEventListener("click", toggleMute);
}
if (pauseBtn){
    pauseBtn.addEventListener("click",togglePause);
}
resetBtn.addEventListener("click", initGame);
function loop(){
    update();
    draw();
    requestAnimationFrame(loop);
}
updateFxUi();
updateMuteUi();
initGame();
loop();