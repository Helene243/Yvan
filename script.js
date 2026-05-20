/*----------------------------------------------------------------
 * CONFIGURATION DU DESIGN (Modifiable)
 *----------------------------------------------------------------*/
const TEXT_CENTRAL = "Samuel Yvan";
const TEXTE_PLUIE = "I love you";

const settings = {
    particles: {
        length: 500,      // Quantité de particules pour le cœur
        duration: 2,      // Vitesse de pulsation
        velocity: 100,    // Vitesse de déplacement
        effect: -0.75,    // Forme du cœur
        size: 30,         // Taille des particules du cœur
    },
    rain: {
        maxTexts: 80,     // Nombre de textes qui tombent
        minSize: 10,      // Taille min du texte qui tombe
        maxSize: 22,      // Taille max du texte qui tombe
    }
};

/*----------------------------------------------------------------
 * LOGIQUE DU CŒUR EN PARTICULES
 *----------------------------------------------------------------*/
const canvas = document.getElementById('pinkboard');
const ctx = canvas.getContext('2d');

class Point {
    constructor(x, y) {
        this.x = x || 0;
        this.y = y || 0;
    }
    clone() { return new Point(this.x, this.y); }
    length(length) {
        if (typeof length == 'undefined') return Math.sqrt(this.x * this.x + this.y * this.y);
        this.normalize();
        this.x *= length;
        this.y *= length;
        return this;
    }
    normalize() {
        const l = this.length();
        this.x /= l;
        this.y /= l;
        return this;
    }
}

class Particle {
    constructor() {
        this.position = new Point();
        this.velocity = new Point();
        this.acceleration = new Point();
        this.age = 0;
    }
    initialize(x, y, dx, dy) {
        this.position.x = x;
        this.position.y = y;
        this.velocity.x = dx;
        this.velocity.y = dy;
        this.acceleration.x = dx * settings.particles.effect;
        this.acceleration.y = dy * settings.particles.effect;
        this.age = 0;
    }
    update(deltaTime) {
        this.position.x += this.velocity.x * deltaTime;
        this.position.y += this.velocity.y * deltaTime;
        this.velocity.x += this.acceleration.x * deltaTime;
        this.velocity.y += this.acceleration.y * deltaTime;
        this.age += deltaTime;
    }
    draw(ctx, image) {
        function ease(t) { return (--t) * t * t + 1; }
        const size = image.width * ease(this.age / settings.particles.duration);
        ctx.globalAlpha = 1 - this.age / settings.particles.duration;
        ctx.drawImage(image, this.position.x - size / 2, this.position.y - size / 2, size, size);
    }
}

class ParticlePool {
    constructor(length) {
        this.particles = new Array(length);
        for (let i = 0; i < this.particles.length; i++) this.particles[i] = new Particle();
        this.firstActive = 0;
        this.firstFree = 0;
        this.duration = settings.particles.duration;
    }
    add(x, y, dx, dy) {
        this.particles[this.firstFree].initialize(x, y, dx, dy);
        this.firstFree++;
        if (this.firstFree == this.particles.length) this.firstFree = 0;
        if (this.firstActive == this.firstFree) {
            this.firstActive++;
            if (this.firstActive == this.particles.length) this.firstActive = 0;
        }
    }
    update(deltaTime) {
        let i;
        if (this.firstActive < this.firstFree) {
            for (i = this.firstActive; i < this.firstFree; i++) this.particles[i].update(deltaTime);
        }
        if (this.firstFree < this.firstActive) {
            for (i = this.firstActive; i < this.particles.length; i++) this.particles[i].update(deltaTime);
            for (i = 0; i < this.firstFree; i++) this.particles[i].update(deltaTime);
        }
        while (this.particles[this.firstActive].age >= this.duration && this.firstActive != this.firstFree) {
            this.firstActive++;
            if (this.firstActive == this.particles.length) this.firstActive = 0;
        }
    }
    draw(ctx, image) {
        let i;
        if (this.firstActive < this.firstFree) {
            for (i = this.firstActive; i < this.firstFree; i++) this.particles[i].draw(ctx, image);
        }
        if (this.firstFree < this.firstActive) {
            for (i = this.firstActive; i < this.particles.length; i++) this.particles[i].draw(ctx, image);
            for (i = 0; i < this.firstFree; i++) this.particles[i].draw(ctx, image);
        }
    }
}

// Fonction mathématique pour tracer la forme du cœur
function pointOnHeart(t) {
    return new Point(
        160 * Math.pow(Math.sin(t), 3),
        130 * Math.cos(t) - 50 * Math.cos(2 * t) - 20 * Math.cos(3 * t) - 10 * Math.cos(4 * t)
    );
}

// Créer la texture d'une particule rose brillante
const particleImage = (() => {
    const canvasPart = document.createElement('canvas');
    const ctxPart = canvasPart.getContext('2d');
    canvasPart.width = settings.particles.size;
    canvasPart.height = settings.particles.size;

    function pointOnHeartSmall(t) {
        return new Point(
            12 * Math.pow(Math.sin(t), 3),
            9 * Math.cos(t) - 3.5 * Math.cos(2 * t) - 1.5 * Math.cos(3 * t) - 0.5 * Math.cos(4 * t)
        );
    }

    ctxPart.beginPath();
    let t = -Math.PI;
    let p = pointOnHeartSmall(t);
    ctxPart.moveTo(canvasPart.width / 2 + p.x, canvasPart.height / 2 - p.y);
    while (t < Math.PI) {
        t += 0.01;
        p = pointOnHeartSmall(t);
        ctxPart.lineTo(canvasPart.width / 2 + p.x, canvasPart.height / 2 - p.y);
    }
    ctxPart.closePath();
    ctxPart.fillStyle = '#ea80b0'; // Rose scintillant identique à la vidéo
    ctxPart.fill();

    const image = new Image();
    image.src = canvasPart.toDataURL();
    return image;
})();

/*----------------------------------------------------------------
 * LOGIQUE DE LA PLUIE DE TEXTE
 *----------------------------------------------------------------*/
const textsArray = [];

class FallingText {
    constructor() {
        this.reset();
        this.y = Math.random() * window.innerHeight;
    }
    reset() {
        this.x = Math.random() * window.innerWidth;
        this.y = -30;
        this.speed = Math.random() * 1.2 + 0.4;
        this.fontSize = Math.random() * (settings.rain.maxSize - settings.rain.minSize) + settings.rain.minSize;
        this.opacity = Math.random() * 0.4 + 0.15;
    }
    update() {
        this.y += this.speed;
        if (this.y > window.innerHeight) this.reset();
    }
    draw() {
        ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
        ctx.font = `${this.fontSize}px 'Courier New', Courier, monospace`; // Style informatique rétro comme la vidéo
        ctx.fillText(TEXTE_PLUIE, this.x, this.y);
    }
}

/*----------------------------------------------------------------
 * BOUCLE PRINCIPALE ET RENDU
 *----------------------------------------------------------------*/
const pool = new ParticlePool(settings.particles.length);
let time;

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// Initialiser la pluie
for (let i = 0; i < settings.rain.maxTexts; i++) {
    textsArray.push(new FallingText());
}

function render() {
    requestAnimationFrame(render);

    const newTime = new Date().getTime() / 1000;
    const deltaTime = newTime - (time || newTime);
    time = newTime;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Dessiner la pluie de texte en arrière-plan
    ctx.globalAlpha = 1.0;
    for (let i = 0; i < textsArray.length; i++) {
        textsArray[i].update();
        textsArray[i].draw();
    }

    // 2. Générer les nouvelles particules du cœur
    const amount = deltaTime * settings.particles.length / settings.particles.duration;
    for (let i = 0; i < amount; i++) {
        const pos = pointOnHeart(Math.random() * 2 * Math.PI - Math.PI);
        const dir = pos.clone().normalize();
        const speed = settings.particles.velocity + Math.random() * 30;
        pool.add(
            canvas.width / 2 + pos.x, 
            canvas.height / 2 - pos.y - 20, 
            dir.x * speed, 
            -dir.y * speed
        );
    }

    // 3. Dessiner le cœur en particules
    pool.update(deltaTime);
    pool.draw(ctx, particleImage);

    // 4. Dessiner le grand texte central au milieu du cœur avec effet "Glow"
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 38px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    // Effet d'ombrage brillant (Glow) autour du prénom
    ctx.shadowBlur = 20;
    ctx.shadowColor = "rgba(255, 105, 180, 0.8)";
    
    ctx.fillText(TEXT_CENTRAL, canvas.width / 2, canvas.height / 2 - 20);
    
    // Réinitialiser l'ombre pour ne pas impacter le reste
    ctx.shadowBlur = 0;
}

// Lancement
setTimeout(render, 500);