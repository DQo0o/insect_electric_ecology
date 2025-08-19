let flowers = [];
let insects = [];
let backgroundImg;
const pollenCount = 100;
const interactionDistance = 50;
const maxPollenOnInsect = 20; // For the user-controlled insect
const maxPollenOnAutonomousInsect = 25; // For regular autonomous insects
const maxPollenOnFlockingInsect = 30; // For flocking insects
const attachmentTime = 7000; // 7 seconds in milliseconds
const separationDuration = 120000; // 5 seconds for gradual separation
const maxFlowers = 60; // Maximum number of flowers
const maxInsects = 60; // Maximum number of insects

// Pollen object pool
let pollenPool = [];

// Insect creation counter
let insectCounter = 0;

function preload() {
  backgroundImg = loadImage(
    "https://raw.githubusercontent.com/DQo0o/testbook/main/floral_background.jpg",
    () => console.log("Image loaded successfully"),
    () => console.error("Failed to load image")
  );
}

function setup() {
  createCanvas(1920, 1080);

  // Initialize pollen pool
  for (let i = 0; i < maxFlowers * pollenCount; i++) {
    pollenPool.push({
      pos: createVector(0, 0), // Initial position doesn't matter
      onInsect: false,
    });
  }

  // Create initial flower and insect
  createNewFlowerAndInsect();
}

function draw() {
  if (backgroundImg) {
    background(backgroundImg);
  } else {
    background(128, 127, 101);
  }

  updateEntities();
  drawEntities();
  displayPollenCounts();
}

function createNewFlowerAndInsect() {
  if (flowers.length < maxFlowers && insects.length < maxInsects) {
    flowers.push(
      new Flower(
        random(width),
        random(height),
        color(random(255), random(255), random(255)) // Bright initial color
      )
    );

    // Make the newly created insect user-controlled
    let newInsect = new Insect(mouseX, mouseY);
    newInsect.userControlled = true;
    insects.push(newInsect);

    // Make the previous insect (if any) autonomous
    if (insects.length > 1) {
      let previousInsect = insects[insects.length - 2];
      previousInsect.userControlled = false;

      // Check for flocking behavior
      insectCounter++;
      if (insectCounter % 3 === 0) {
        previousInsect.flocking = true;
        previousInsect.maxPollen = maxPollenOnFlockingInsect;
      } else {
        previousInsect.maxPollen = maxPollenOnAutonomousInsect;
      }
    }
  }
}

// Flower Class
class Flower {
  constructor(x, y, color) {
    this.pos = createVector(x, y);
    this.originalColor = color;
    this.color = this.originalColor;
    this.pollen = this.createPollen();
    this.bindTime = null;
    this.separating = false;
    this.separationStartTime = null;
    this.state = "new";
    this.flashTimer = 0;
    this.blinkStartTime = millis(); // Add this line
  }

  createPollen() {
    let pollen = [];
    for (let i = 0; i < pollenCount; i++) {
      let angle = random(TWO_PI);
      let radius = random(30, 40);
      let p = pollenPool.pop(); // Get pollen from the pool
      p.pos.set(cos(angle) * radius, sin(angle) * radius);
      p.onInsect = false;
      pollen.push(p);
    }
    return pollen;
  }

  draw() {
    push();
    translate(this.pos.x, this.pos.y);

    // Color handling based on state
    switch (this.state) {
      case "new":
        fill(this.originalColor);
        break;
      case "interacting":
        fill(this.color); // Use the slightly shifted color
        if (millis() - this.flashTimer < 200) {
          fill("yellow"); // Flash yellow briefly
        }
        break;
      case "leaving":
        if (millis() - this.flashTimer < 200) {
          fill("red"); // Flash red briefly
        } else {
          fill(this.originalColor);
          this.state = this.pollen.length > 0 ? "new" : "empty";
        }
        break;
      case "empty":
        fill(128, 128, 128); // Gray color for empty flowers
        break;
    }

    // Draw flower with 6 petals
    beginShape();
    for (let i = 0; i < 6; i++) {
      let angle = (TWO_PI * i) / 6;
      let x = cos(angle) * 40;
      let y = sin(angle) * 40;
      vertex(x, y);
    }
    endShape(CLOSE);

    this.pollen.forEach((p) => {
      if (!p.onInsect) {
        fill(255, 200, 0);
        let jitterX = random(-2, 2); // Add jitter
        let jitterY = random(-2, 2);
        circle(p.pos.x + jitterX, p.pos.y + jitterY, 5);
      }
    });
    pop();
  }

  update(insect) {
    if (insect) {
      this.checkInteraction(insect);
      this.updateSeparation(insect);
    }
  }

  checkInteraction(insect) {
    if (insect.full || this.separating || insect.separating) return;

    let distance = p5.Vector.dist(this.pos, insect.pos);
    if (distance < interactionDistance) {
      this.transferPollen(insect);
      if (this.bindTime === null) {
        this.bindTime = millis();
        insect.bindTime = millis();

        // Update flower state and color
        if (this.state === "new") {
          this.state = "interacting";
          this.color = color(
            red(this.originalColor) * 0.9,
            green(this.originalColor) * 0.9,
            blue(this.originalColor) * 0.9
          );
          this.flashTimer = millis(); // Start the yellow flash timer
        }
      }
    }
  }

  transferPollen(insect) {
    let maxPollen = insect.userControlled
      ? maxPollenOnInsect
      : insect.flocking
      ? maxPollenOnFlockingInsect
      : maxPollenOnAutonomousInsect;

    if (insect.pollen.length < maxPollen) {
      for (let i = this.pollen.length - 1; i >= 0; i--) {
        let p = this.pollen[i];
        if (!p.onInsect && random() < 0.1) {
          p.onInsect = true;
          insect.pollen.push(p);
          this.pollen.splice(i, 1); // Remove from flower

          // Slightly shift flower color after pollen collection
          this.color = color(
            red(this.originalColor) * 0.9,
            green(this.originalColor) * 0.9,
            blue(this.originalColor) * 0.9
          );
          break;
        }
      }

      if (insect.pollen.length >= maxPollen) {
        insect.full = true;
        createNewFlowerAndInsect(); // Create a new flower and insect
      }
    }
  }

  updateSeparation(insect) {
    const currentTime = millis();

    if (
      !this.separating &&
      this.bindTime !== null &&
      currentTime - this.bindTime > attachmentTime
    ) {
      this.separating = true;
      insect.separating = true;
      this.separationStartTime = currentTime;
      insect.separationStartTime = currentTime;
    }

    if (this.separating) {
      let separationProgress =
        (currentTime - this.separationStartTime) / separationDuration;
      if (separationProgress >= 1) {
        // Separation complete
        this.bindTime = null;
        this.separating = false;
        insect.bindTime = null;
        insect.separating = false;
        insect.full = false;
        insect.targetFlower = null; // Reset target flower

        // Return pollen to the pool
        insect.pollen.forEach((p) => {
          p.onInsect = false;
          pollenPool.push(p);
        });
        insect.pollen = [];

        // Update flower state
        this.state = "leaving";
        this.flashTimer = millis(); // Start the flash timer
      } else {
        // Gradual separation
        let originalDistance = p5.Vector.dist(this.pos, insect.pos);
        let newDistance =
          originalDistance + interactionDistance * separationProgress;
        let direction = p5.Vector.sub(insect.pos, this.pos).normalize();
        insect.pos = p5.Vector.add(this.pos, direction.mult(newDistance));
      }
    }
  }
}

// Insect Class
class Insect {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.pollen = [];
    this.full = false;
    this.bindTime = null;
    this.separating = false;
    this.separationStartTime = null;
    this.wingAngle = 0;
    this.color = this.getRandomColor(); // Assign random color to insect
    this.velocity = createVector(random(-2, 2), random(-2, 2)); // For autonomous movement
    this.userControlled = false; // Initially not user-controlled
    this.targetFlower = null; // Target flower for autonomous movement
    this.flocking = false; // Initially not flocking
    this.maxPollen = maxPollenOnInsect; // Initial pollen capacity
  }

  getRandomColor() {
    const colors = ["purple", "green", "yellow", "blue"];
    return colors[floor(random(colors.length))];
  }

  draw() {
    push();
    translate(this.pos.x, this.pos.y);
    fill(this.color); // Use the insect's random color
    ellipse(0, 0, 30, 20); // Draw the body as an ellipse

    // Draw wings
    fill(200, 200, 255); // Light blue wings
    rotate(sin(this.wingAngle) * 0.5); // Flap the wings
    ellipse(-15, -10, 20, 10);
    ellipse(15, -10, 20, 10);

    this.pollen.forEach((p) => {
      let angle = random(TWO_PI);
      let radius = random(10, 15);
      fill("orange"); // Change pollen color on insect
      circle(cos(angle) * radius, sin(angle) * radius, 5);
    });
    pop();
  }

  update() {
    if (this.userControlled) {
      this.pos.set(mouseX, mouseY);
      this.wingAngle += 0.2;
    } else if (this.flocking) {
      this.flockingBehavior();
    } else {
      this.autonomousMovement();
    }
  }

  autonomousMovement() {
    // If not carrying max pollen and not currently interacting with a flower
    if (!this.full && !this.separating && !this.bindTime) {
      // Find a target flower if there isn't one
      if (!this.targetFlower || this.targetFlower.pollen.length === 0) {
        this.findTargetFlower();
      }

      if (this.targetFlower) {
        // Move towards the target flower
        let direction = p5.Vector.sub(
          this.targetFlower.pos,
          this.pos
        ).normalize();
        this.pos.add(direction.mult(2)); // Adjust speed as needed

        // Check for interaction with the target flower
        let distance = p5.Vector.dist(this.pos, this.targetFlower.pos);
        if (distance < interactionDistance) {
          this.targetFlower.transferPollen(this);
          if (this.bindTime === null) {
            this.bindTime = millis();
            this.targetFlower.bindTime = millis();
          }
        }
      }
    } else {
      // If interacting with a flower, update separation
      if (this.targetFlower) {
        this.targetFlower.updateSeparation(this);
      }
    }

    this.wingAngle += 0.2; // Animate wings

    // Keep insect within canvas bounds
    this.stayWithinBounds();
  }

  flockingBehavior() {
    // Implement flocking algorithm here (cohesion, separation, alignment, target following)

    // Example (replace with your flocking logic):
    let target = createVector(mouseX, mouseY); // Follow the mouse
    let desired = p5.Vector.sub(target, this.pos);
    desired.normalize();
    desired.mult(2); // Adjust speed as needed
    let steer = p5.Vector.sub(desired, this.velocity);
    steer.limit(0.1); // Limit steering force
    this.velocity.add(steer);
    this.pos.add(this.velocity);

    this.wingAngle += 0.2; // Animate wings

    // Keep insect within canvas bounds
    this.stayWithinBounds();

    // Check for interaction with flowers (similar to autonomousMovement)
    this.checkFlowerInteractions();
  }

  checkFlowerInteractions() {
    // If not carrying max pollen and not currently interacting with a flower
    if (!this.full && !this.separating && !this.bindTime) {
      // Find a target flower
      let targetFlower = flowers.find(
        (flower) =>
          flower.pollen.length > 0 &&
          p5.Vector.dist(this.pos, flower.pos) < interactionDistance
      );

      if (targetFlower) {
        targetFlower.transferPollen(this);
        if (this.bindTime === null) {
          this.bindTime = millis();
          targetFlower.bindTime = millis();
        }
      }
    } else {
      // If interacting with a flower, update separation
      if (this.targetFlower) {
        this.targetFlower.updateSeparation(this);
      }
    }
  }

  findTargetFlower() {
    let availableFlowers = flowers.filter((flower) => flower.pollen.length > 0);
    if (availableFlowers.length > 0) {
      this.targetFlower = random(availableFlowers);
    } else {
      this.targetFlower = null;
    }
  }

  stayWithinBounds() {
    if (this.pos.x < 0 || this.pos.x > width) {
      this.velocity.x *= -1;
    }
    if (this.pos.y < 0 || this.pos.y > height) {
      this.velocity.y *= -1;
    }
  }
}

function updateEntities() {
  flowers.forEach((flower, index) => {
    if (insects[index]) {
      flower.update(insects[index]);
    }
  });

  insects.forEach((insect) => {
    insect.update();
  });
}

function drawEntities() {
  flowers.forEach((flower) => {
    flower.draw();
  });
  insects.forEach((insect) => {
    insect.draw();
  });
}

function displayPollenCounts() {
  fill(0);
  textSize(16);
  flowers.forEach((flower, index) => {
    text(
      `Flower ${index + 1} pollen: ${
        flower.pollen.filter((p) => !p.onInsect).length
      }`,
      10,
      30 + index * 30
    );
  });
  insects.forEach((insect, index) => {
    text(
      `Insect ${index + 1} pollen: ${insect.pollen.length}`,
      200,
      30 + index * 30
    );
  });
}
