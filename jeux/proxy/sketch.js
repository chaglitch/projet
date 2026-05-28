// ============================
// VARIABLES GLOBALES
// ============================
let video;
let facemesh;
let predictions = [];

let images = [];
let currentIndex = 0;

// distance du visage
let faceSize = 0;
let smoothFaceSize = 0;

// calibration automatique
let minSize = 9999;
let maxSize = 0;

// états du jeu
let isClose = false;
let wasClose = false;
let closeThreshold = 0.7;
let hasChanged = false; // Pour éviter de changer plusieurs fois

// portes coulissantes (nuages)
let doorPosition = 0; // 0 = ouvert, 1 = fermé
let nuage;
let leftClouds = [];  // Nuages de la porte gauche
let rightClouds = [];  // Nuages de la porte droite

// questions
let questions = [
  {
    question: "Quelle heure est-il ?",
    answers: ["16h05", "03h38", "10h32"]
  },
  {
    question: "Quelle heure est-il ?",
    answers: ["Il est minuit", "12h12", "23h34"]
  },
  {
    question: "Quelle heure est-il ?",
    answers: ["18h21", "13h57", "18h16"]
  },
  {
    question: "Quelle heure est-il ?",
    answers: ["14h49", "12h58", "22h01"]
  },
  {
    question: "Quelle heure est-il ?",
    answers: ["05h14", "12h12", "17h24"]
  },
  {
    question: "Quelle heure est-il ?",
    answers: ["6h00", "12h12", "23h34"]
  }
];

// ============================
// PRELOAD
// ============================
function preload() {
  // Charger les photos
  for (let i = 1; i <= 6; i++) {
    images[i - 1] = loadImage("horloge/horloge" + i + ".jpeg");
  }
  
  // Charger l'image du nuage
  nuage = loadImage("photo/nuage.png");
}

// ============================
// SETUP
// ============================
function setup() {
  createCanvas(800, 600);

  // caméra
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // FaceMesh
  facemesh = ml5.facemesh(video, () => {
    console.log("FaceMesh prêt");
  });

  facemesh.on("predict", results => {
    predictions = results;
  });

  imageMode(CENTER);
  textAlign(CENTER);
  textFont("Arial");
  
  // Créer les nuages pour la porte GAUCHE
  for (let i = 0; i < 25; i++) {
    leftClouds.push({
      x: random(-width, 0),
      y: random(-50, height + 50),
      size: random(150, 350),
      rotation: random(TWO_PI),
      alpha: random(200, 255)
    });
  }
  
  // Créer les nuages pour la porte DROITE
  for (let i = 0; i < 25; i++) {
    rightClouds.push({
      x: random(width, width * 2),
      y: random(-50, height + 50),
      size: random(150, 350),
      rotation: random(TWO_PI),
      alpha: random(200, 255)
    });
  }
}

// ============================
// DRAW
// ============================
function draw() {
  background(0);

  // ----------------------------
  // DÉTECTION DU VISAGE
  // ----------------------------
  if (predictions.length > 0) {
    let face = predictions[0].scaledMesh;

    let leftCheek = face[234];
    let rightCheek = face[454];

    let rawSize = dist(
      leftCheek[0], leftCheek[1],
      rightCheek[0], rightCheek[1]
    );

    smoothFaceSize = lerp(smoothFaceSize, rawSize, 0.1);
    faceSize = smoothFaceSize;

    minSize = min(minSize, faceSize);
    maxSize = max(maxSize, faceSize);

    let normalized = map(faceSize, minSize, maxSize, 0, 1);
    normalized = constrain(normalized, 0, 1);

    wasClose = isClose;
    isClose = normalized > closeThreshold;
    
    // Debug
    console.log("Distance:", normalized.toFixed(2), "isClose:", isClose, "wasClose:", wasClose, "doorPosition:", doorPosition.toFixed(2), "currentIndex:", currentIndex);
  }

  // ----------------------------
  // IMAGE
  // ----------------------------
  if (images[currentIndex]) {
    image(images[currentIndex], width / 2, height / 2, width, height);
  }

  // ----------------------------
  // LOGIQUE JEU
  // ----------------------------
  if (isClose) {
    // Fermer les portes (nuages entrent)
    doorPosition = lerp(doorPosition, 1, 0.05);
  } else {
    // Ouvrir les portes (nuages sortent)
    doorPosition = lerp(doorPosition, 0, 0.08);
    
    // Si on était proche et qu'on ne l'est plus, changer l'image
    if (wasClose && !hasChanged) {
      console.log("CHANGEMENT D'IMAGE ! De", currentIndex, "à", (currentIndex + 1) % images.length);
      nextImage();
      hasChanged = true;
    }
  }
  
  // Réinitialiser hasChanged quand on s'approche à nouveau
  if (isClose && !wasClose) {
    hasChanged = false;
  }
  
  // MODIFIÉ : Dessiner la question TOUT LE TEMPS avec l'image
  drawQuestion();

  // MODIFIÉ : Les nuages apparaissent par-dessus quand on s'avance (doorPosition > 0.01)
  if (doorPosition > 0.01) {
    drawSlidingDoors();
  }
}

// ============================
// PORTES COULISSANTES
// ============================
function drawSlidingDoors() {
  push();
  
  // Position des portes - augmentée pour un coulissement complet
  let slideOffset = doorPosition * width;
  
  // Porte GAUCHE (entre de la gauche)
  push();
  for (let cloud of leftClouds) {
    tint(255, cloud.alpha);
    push();
    translate(cloud.x + slideOffset, cloud.y);
    rotate(cloud.rotation);
    image(nuage, 0, 0, cloud.size, cloud.size * 0.7);
    pop();
  }
  pop();
  
  // Porte DROITE (entre de la droite)
  push();
  for (let cloud of rightClouds) {
    tint(255, cloud.alpha);
    push();
    translate(cloud.x - slideOffset, cloud.y);
    rotate(cloud.rotation);
    image(nuage, 0, 0, cloud.size, cloud.size * 0.7);
    pop();
  }
  pop();
  
  noTint();
  pop();
}

// ============================
// QUESTION
// ============================
function drawQuestion() {
  push();
  
  // Fond semi-transparent
  fill(0, 180);
  noStroke();
  rect(0, height - 200, width, 200);

  // Question
  fill(255);
  textSize(22);
  text(questions[currentIndex].question, width / 2, height - 150);

  // Réponses
  textSize(18);
  for (let i = 0; i < questions[currentIndex].answers.length; i++) {
    text(
      questions[currentIndex].answers[i],
      width / 2,
      height - 110 + i * 30
    );
  }
  
  pop();
}

// ============================
// IMAGE SUIVANTE
// ============================
function nextImage() {
  currentIndex++;
  if (currentIndex >= images.length) {
    currentIndex = 0;
  }
}