let x, y;
let dx, dy;
let speed = 2;

let history = [];
let opacities = [];

let lastRPosition = null;
let returnToPrevious = false;

let rewinding = false;

// Traînée de la balle
let trailLength = 15;
let trailPositions = [];

// Paillettes
let sparkles = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  x = width / 2;
  y = height / 2;

  history.push([x, y]);
  opacities.push(255);

  setRandomDirection();
}

function draw() {
  background(0); // fond noir

  // RETOUR APRÈS R
  if (returnToPrevious && lastRPosition) {
    x = lastRPosition[0];
    y = lastRPosition[1];
    returnToPrevious = false;
    setRandomDirection();
  }

  // REMBOBINAGE AVEC W
  else if (rewinding && history.length > 1) {
    history.pop();
    opacities.pop();
    let prev = history[history.length - 1];
    x = prev[0];
    y = prev[1];
  }

  // MOUVEMENT NORMAL
  else {
    x += dx;
    y += dy;

    if (x < 0 || x > width) dx *= -1;
    if (y < 0 || y > height) dy *= -1;

    history.push([x, y]);
    opacities.push(255);
  }

  // TRAJECTOIRE FIXE
  noFill();
  for (let i = 0; i < history.length - 1; i++) {
    stroke(255, opacities[i]);
    strokeWeight(2);
    line(
      history[i][0], history[i][1],
      history[i + 1][0], history[i + 1][1]
    );
  }

  // TRAÎNÉE DE LA BALLE
  trailPositions.push([x, y]);
  if (trailPositions.length > trailLength) trailPositions.shift();

  noFill();
  for (let i = 0; i < trailPositions.length - 1; i++) {
    let alpha = map(i, 0, trailPositions.length - 1, 0, 255);
    stroke(255, alpha);
    strokeWeight(4);
    line(
      trailPositions[i][0], trailPositions[i][1],
      trailPositions[i + 1][0], trailPositions[i + 1][1]
    );
  }

  // AJOUTER DES PAILLETTES
  // Chaque frame, créer quelques petits points autour de la balle
  for (let i = 0; i < 3; i++) {
    let angle = random(TWO_PI);
    let radius = random(5, 15);
    sparkles.push({
      x: x + cos(angle) * radius,
      y: y + sin(angle) * radius,
      alpha: 255,
      size: random(2, 5)
    });
  }

  // Dessiner les paillettes et réduire leur alpha
  for (let i = sparkles.length - 1; i >= 0; i--) {
    let s = sparkles[i];
    fill(255, s.alpha);
    noStroke();
    circle(s.x, s.y, s.size);
    s.alpha -= 10; // diminue la luminosité
    if (s.alpha <= 0) sparkles.splice(i, 1); // supprimer quand invisible
  }

  // CERCLE BLANC
  fill(255);
  noStroke();
  circle(x, y, 10);
}

function setRandomDirection() {
  let angle = random(TWO_PI);
  dx = cos(angle) * speed;
  dy = sin(angle) * speed;
}

function keyPressed() {
  if (key === 'r' || key === 'R') {
    lastRPosition = [x, y];
    for (let i = 0; i < opacities.length; i++) {
      opacities[i] = max(0, opacities[i] / 2);
    }
    returnToPrevious = true;
  }

  if (key === 'w' || key === 'W') {
    rewinding = !rewinding;
    if (!rewinding) setRandomDirection();
  }

  if (key === 'u' || key === 'U') {
    if (history.length > 1) {
      history.pop();
      opacities.pop();
      let prev = history[history.length - 1];
      x = prev[0];
      y = prev[1];
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
