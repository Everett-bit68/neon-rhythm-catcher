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
const keys = { left: false, right: false};
let state = {};
function initGame(){
    state = {
        stage: 1,
        score: 0,
        streak: 0,
        lives:3,
        gameOver: false,
        spawnTimer: STAGE_1_SPAWN_INTERVAL - 25,
        spawnInterval: STAGE_1_SPAWN_INTERVAL,
        catcher: {
            x: canvas.width /2,
            y: canvas.height - 44,
            w: 104,
            h: 16,
            speed: 8,
        },
        items: []
    };
    statusText.textContent = "Move with Mouse, Touch, or Left/Right Arrows. Catch beats and dodge spikes.";
    updateHud();
}
function updateHud(){
    stageVal.textContent = state.stage;
    scoreVal.textContent = state.score;
    streakVal.textContent = state.streak;
    livesVal.textContent = state.lives;
}
function spawnItem(){
    const margin = 44;
    const x = margin + Math.random() * (canvas.width - margin * 2);
    const isHazard = Math.random() < 0.24;
    state.items.push({
        x,
        y: -18,
        r: isHazard ? 14: 12,
        vy: STAGE_1_DROP_SPEED,
        type: isHazard ? "hazard" : "beat"
    });
}
function clampCatcher(){
    const halfW = state.catcher.w /2;
    if (state.catcher.x < halfW + 12) state.catcher.x = halfW + 12;
    if (state.catcher.x > canvas.width - halfW -12) state.catcher.x =  canvas.width - halfW - 12;
}
function update(){
    if (state.gameOver) return;
    if (keys.left) state.catcher.x -= state.catcher.speed;
    if (keys.right) state.catcher.x += state.catcher.speed;
    clampCatcher();
    state.spawnTimer++;
    if (state.spawnTimer >= state.spawnInterval){
        state.spawnTimer = 0;
        spawnItem();
    }
    const c = state.catcher;
    const cLeft = c.x - c.w /2;
    const cRight = c.x + c.w /2;
    const cTop = c.y - c.h /2;
    const cBottom = c.y + c.h /2;
    for (let i = state.items.length -1; i>=0; i--){
        const item = state.items[i];
        item.y += item.vy;
        const hitX = item.x + item.r > cLeft && item.x - item.r < cRight;
        const hitY = item.y + item.r > cTop && item.y -item.r <cBottom;
        if (hitX && hitY){
            if (item.type === "beat"){
                state.streak +=1;
                state.score += 100;
            } else {
                state.streak = 0;
                state.lives -=1;
                if (state.lives <=0){
                    state.lives = 0;
                    state.gameOver = true;
                    statusText.textContent = `Game Over! Final Score: ${state.score}. Press R or click RESET to play again.`;
                }
            }
            state.items.splice(i,1);
            updateHud();
            continue;
        }
        if (item.y - item.r > canvas.height){
            if (item.type === "beat"){
                state.streak = 0;
                updateHud();
            }
            state.items.splice(i,1);
        }
    }
}
function draw(){
    ctx.clearRect(0,0, canvas.width, canvas.height);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, state.catcher.y);
    ctx.lineTo(canvas.width - 20, state.catcher.y);
    ctx.stroke();
    for (const item of state.items){
        if (item.type === "beat"){
            ctx.fillStyle = "#00f5d4";
            ctx.beginPath();
            ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2);
            ctx.fill();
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
    const c = state.catcher;
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(c.x - c.w / 2, c.y - c.h/2, c.w, c.h,8);
    ctx.fill();
    if (state.gameOver){
        ctx.fillStyle = "rgba(11,14,23,0.72)";
        ctx.fillRect(0,0,canvas.width, canvas.height);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 28px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("RUN OVER", canvas.width/2, canvas.height/2-12);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "16px sans-serif";
        ctx.fillText(`Final Score: ${state.score} | Press R to Restart`, canvas.width/2, canvas.height/2+20);
    }
}
function setCatcherFromClientX(clientX){
    if (state.gameOver) return;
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
    if (key === "r") initGame();
});
document.addEventListener("keyup",(e)=>{
    const key = e.key.toLowerCase();
    if (key === "arrowleft" || key === "a") keys.left = false;
    if (key === "arrowright" || key === "d") keys.right = false;
});
resetBtn.addEventListener("click", initGame);
function loop(){
    update();
    draw();
    requestAnimationFrame(loop);
}
initGame();
loop();