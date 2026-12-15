const dice = document.getElementById('dice');
const cooldownBar = document.getElementById('cooldown-bar');
const cooldownProgress = document.getElementById('cooldown-progress');

let isRolling = false;
let audioCtx = null;
let currentNumber = 6;

const dotLayouts = {
    1: ['center'],
    2: ['top-right', 'bottom-left'],
    3: ['top-right', 'center', 'bottom-left'],
    4: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
    5: ['top-left', 'top-right', 'center', 'bottom-left', 'bottom-right'],
    6: ['top-left', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-right']
};

function playWoodKnock(isLanding = false) {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const duration = isLanding ? 0.085 : 0.065;

    const bodyOsc = audioCtx.createOscillator();
    bodyOsc.type = 'sine';
    const frequency = isLanding ? 95 : 130 + Math.random() * 65;
    bodyOsc.frequency.setValueAtTime(frequency, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(35, now + duration);

    const resonanceOsc = audioCtx.createOscillator();
    resonanceOsc.type = 'triangle';
    resonanceOsc.frequency.setValueAtTime(frequency * 2.1, now);
    resonanceOsc.frequency.exponentialRampToValueAtTime(55, now + duration * 0.7);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isLanding ? 380 : 520, now);

    const gain = audioCtx.createGain();
    const volume = isLanding ? 0.55 : 0.25 + Math.random() * 0.15;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    bodyOsc.connect(filter);
    resonanceOsc.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    bodyOsc.start(now);
    resonanceOsc.start(now);
    bodyOsc.stop(now + duration);
    resonanceOsc.stop(now + duration);
}

function getDifferentRandomNumber(previous) {
    let nextNumber;
    do {
        nextNumber = Math.floor(Math.random() * 6) + 1;
    } while (nextNumber === previous);
    return nextNumber;
}

function renderDice(number) {
    currentNumber = number;
    dice.className = `dice dice-${number} rolling`;
    dice.innerHTML = dotLayouts[number]
        .map(position => `<span class="dot ${position}"></span>`)
        .join('');
}

function startCooldown() {
    cooldownProgress.style.transition = 'none';
    cooldownProgress.style.transform = 'scaleX(1)';
    cooldownBar.classList.add('active');

    cooldownProgress.getBoundingClientRect();

    cooldownProgress.style.transition = 'transform 2s linear';
    cooldownProgress.style.transform = 'scaleX(0)';
}

document.addEventListener('click', () => {
    if (isRolling) return;
    
    isRolling = true;
    document.body.classList.add('locked');

    const totalSteps = Math.floor(Math.random() * (16 - 9 + 1)) + 9;
    const stepDelays = [];
    let totalDuration = 0;

    for (let i = 1; i < totalSteps; i++) {
        const progress = i / (totalSteps - 1);
        const stepMs = Math.round(45 + Math.pow(progress, 2) * 145);
        stepDelays.push(stepMs);
        totalDuration += stepMs;
    }

    dice.style.setProperty('--roll-duration', `${totalDuration}ms`);

    renderDice(getDifferentRandomNumber(currentNumber));
    playWoodKnock(false);

    let stepIndex = 0;

    function nextStep() {
        const isLastStep = stepIndex === stepDelays.length - 1;
        
        renderDice(getDifferentRandomNumber(currentNumber));
        playWoodKnock(isLastStep);

        if (!isLastStep) {
            const delay = stepDelays[stepIndex];
            stepIndex++;
            setTimeout(nextStep, delay);
        } else {
            dice.classList.remove('rolling');
            startCooldown();

            setTimeout(() => {
                isRolling = false;
                document.body.classList.remove('locked');
                cooldownBar.classList.remove('active');
            }, 2000);
        }
    }

    setTimeout(nextStep, stepDelays[stepIndex++]);
});
