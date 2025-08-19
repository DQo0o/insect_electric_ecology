import React, { useEffect, useRef, useState } from 'react';

const Screensaver = () => {
  const canvasRef = useRef(null);
  const [startTime] = useState(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [showExitHint, setShowExitHint] = useState(true);
  
  useEffect(() => {
    // Timer for elapsed time
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    
    // Hide exit hint after 5 seconds
    const hintTimer = setTimeout(() => {
      setShowExitHint(false);
    }, 5000);
    
    return () => {
      clearInterval(timer);
      clearTimeout(hintTimer);
    };
  }, [startTime]);
  
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  const handleExit = () => {
    if (window.confirm('Exit screensaver?')) {
      window.history.back();
    }
  };
  
  useEffect(() => {
    // Add event listeners for exit
    const handleClick = () => handleExit();
    const handleKeyPress = () => handleExit();
    const handleMouseMove = () => handleExit();
    
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKeyPress);
    document.addEventListener('mousemove', handleMouseMove);
    
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKeyPress);
      document.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);
  
  useEffect(() => {
    // Load p5.js dynamically
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.7.0/p5.min.js';
    script.onload = () => {
      // Initialize p5.js sketch after library loads
      initializeSketch();
    };
    document.head.appendChild(script);
    
    return () => {
      document.head.removeChild(script);
    };
  }, []);
  
  const initializeSketch = () => {
    // P5.js sketch code (same as standalone version)
    new window.p5((p) => {
      let flowers = [];
      let insects = [];
      let backgroundImg;
      const pollenCount = 100;
      const interactionDistance = 50;
      const maxPollenOnAutonomousInsect = 25;
      const maxPollenOnFlockingInsect = 30;
      const attachmentTime = 7000;
      const separationDuration = 120000;
      const maxFlowers = 60;
      const maxInsects = 60;
      let pollenPool = [];
      let insectCounter = 0;
      
      p.preload = () => {
        backgroundImg = p.loadImage(
          "https://raw.githubusercontent.com/DQo0o/testbook/main/floral_background.jpg"
        );
      };
      
      p.setup = () => {
        const canvas = p.createCanvas(window.innerWidth, window.innerHeight);
        canvas.parent(canvasRef.current);
        
        // Initialize pollen pool
        for (let i = 0; i < maxFlowers * pollenCount; i++) {
          pollenPool.push({
            pos: p.createVector(0, 0),
            onInsect: false,
          });
        }
        
        createNewFlowerAndInsect();
      };
      
      p.windowResized = () => {
        p.resizeCanvas(window.innerWidth, window.innerHeight);
      };
      
      p.draw = () => {
        if (backgroundImg) {
          let imgAspect = backgroundImg.width / backgroundImg.height;
          let canvasAspect = p.width / p.height;
          
          if (imgAspect > canvasAspect) {
            let scaledHeight = p.height;
            let scaledWidth = scaledHeight * imgAspect;
            p.image(backgroundImg, (p.width - scaledWidth) / 2, 0, scaledWidth, scaledHeight);
          } else {
            let scaledWidth = p.width;
            let scaledHeight = scaledWidth / imgAspect;
            p.image(backgroundImg, 0, (p.height - scaledHeight) / 2, scaledWidth, scaledHeight);
          }
        } else {
          p.background(128, 127, 101);
        }
        
        updateEntities();
        drawEntities();
        displayPollenCounts();
      };
      
      const createNewFlowerAndInsect = () => {
        if (flowers.length < maxFlowers && insects.length < maxInsects) {
          flowers.push(
            new Flower(
              p.random(p.width * 0.1, p.width * 0.9),
              p.random(p.height * 0.1, p.height * 0.9),
              p.color(p.random(100, 255), p.random(100, 255), p.random(100, 255))
            )
          );
          
          let newInsect = new Insect(p.random(p.width), p.random(p.height));
          newInsect.userControlled = false;
          
          insectCounter++;
          if (insectCounter % 3 === 0) {
            newInsect.flocking = true;
            newInsect.maxPollen = maxPollenOnFlockingInsect;
          } else {
            newInsect.maxPollen = maxPollenOnAutonomousInsect;
          }
          
          insects.push(newInsect);
        }
      };
      
      class Flower {
        constructor(x, y, color) {
          this.pos = p.createVector(x, y);
          this.originalColor = color;
          this.color = this.originalColor;
          this.pollen = this.createPollen();
          this.bindTime = null;
          this.separating = false;
          this.separationStartTime = null;
          this.state = "new";
          this.flashTimer = 0;
        }
        
        createPollen() {
          let pollen = [];
          for (let i = 0; i < pollenCount; i++) {
            let angle = p.random(p.TWO_PI);
            let radius = p.random(30, 40);
            let pollenItem = pollenPool.pop();
            if (pollenItem) {
              pollenItem.pos.set(p.cos(angle) * radius, p.sin(angle) * radius);
              pollenItem.onInsect = false;
              pollen.push(pollenItem);
            }
          }
          return pollen;
        }
        
        draw() {
          p.push();
          p.translate(this.pos.x, this.pos.y);
          
          switch (this.state) {
            case "new":
              p.fill(this.originalColor);
              break;
            case "interacting":
              p.fill(this.color);
              if (p.millis() - this.flashTimer < 200) {
                p.fill("yellow");
              }
              break;
            case "leaving":
              if (p.millis() - this.flashTimer < 200) {
                p.fill("red");
              } else {
                p.fill(this.originalColor);
                this.state = this.pollen.length > 0 ? "new" : "empty";
              }
              break;
            case "empty":
              p.fill(128, 128, 128);
              break;
          }
          
          p.beginShape();
          for (let i = 0; i < 6; i++) {
            let angle = (p.TWO_PI * i) / 6;
            let x = p.cos(angle) * 40;
            let y = p.sin(angle) * 40;
            p.vertex(x, y);
          }
          p.endShape(p.CLOSE);
          
          this.pollen.forEach((pollenItem) => {
            if (!pollenItem.onInsect) {
              p.fill(255, 200, 0);
              let jitterX = p.random(-2, 2);
              let jitterY = p.random(-2, 2);
              p.circle(pollenItem.pos.x + jitterX, pollenItem.pos.y + jitterY, 5);
            }
          });
          p.pop();
        }
        
        update(insect) {
          if (insect) {
            this.checkInteraction(insect);
            this.updateSeparation(insect);
          }
        }
        
        checkInteraction(insect) {
          if (insect.full || this.separating || insect.separating) return;
          
          let distance = window.p5.Vector.dist(this.pos, insect.pos);
          if (distance < interactionDistance) {
            this.transferPollen(insect);
            if (this.bindTime === null) {
              this.bindTime = p.millis();
              insect.bindTime = p.millis();
              
              if (this.state === "new") {
                this.state = "interacting";
                this.color = p.color(
                  p.red(this.originalColor) * 0.9,
                  p.green(this.originalColor) * 0.9,
                  p.blue(this.originalColor) * 0.9
                );
                this.flashTimer = p.millis();
              }
            }
          }
        }
        
        transferPollen(insect) {
          let maxPollen = insect.flocking ? maxPollenOnFlockingInsect : maxPollenOnAutonomousInsect;
          
          if (insect.pollen.length < maxPollen) {
            for (let i = this.pollen.length - 1; i >= 0; i--) {
              let pollenItem = this.pollen[i];
              if (!pollenItem.onInsect && p.random() < 0.1) {
                pollenItem.onInsect = true;
                insect.pollen.push(pollenItem);
                this.pollen.splice(i, 1);
                
                this.color = p.color(
                  p.red(this.originalColor) * 0.9,
                  p.green(this.originalColor) * 0.9,
                  p.blue(this.originalColor) * 0.9
                );
                break;
              }
            }
            
            if (insect.pollen.length >= maxPollen) {
              insect.full = true;
              createNewFlowerAndInsect();
            }
          }
        }
        
        updateSeparation(insect) {
          const currentTime = p.millis();
          
          if (!this.separating && this.bindTime !== null && currentTime - this.bindTime > attachmentTime) {
            this.separating = true;
            insect.separating = true;
            this.separationStartTime = currentTime;
            insect.separationStartTime = currentTime;
          }
          
          if (this.separating) {
            let separationProgress = (currentTime - this.separationStartTime) / separationDuration;
            if (separationProgress >= 1) {
              this.bindTime = null;
              this.separating = false;
              insect.bindTime = null;
              insect.separating = false;
              insect.full = false;
              insect.targetFlower = null;
              
              insect.pollen.forEach((pollenItem) => {
                pollenItem.onInsect = false;
                pollenPool.push(pollenItem);
              });
              insect.pollen = [];
              
              this.state = "leaving";
              this.flashTimer = p.millis();
            }
          }
        }
      }
      
      class Insect {
        constructor(x, y) {
          this.pos = p.createVector(x, y);
          this.pollen = [];
          this.full = false;
          this.bindTime = null;
          this.separating = false;
          this.separationStartTime = null;
          this.wingAngle = 0;
          this.color = this.getRandomColor();
          this.velocity = p.createVector(p.random(-2, 2), p.random(-2, 2));
          this.userControlled = false;
          this.targetFlower = null;
          this.flocking = false;
          this.maxPollen = maxPollenOnAutonomousInsect;
          this.wanderAngle = p.random(p.TWO_PI);
        }
        
        getRandomColor() {
          const colors = ["purple", "green", "yellow", "blue", "red", "orange"];
          return colors[p.floor(p.random(colors.length))];
        }
        
        draw() {
          p.push();
          p.translate(this.pos.x, this.pos.y);
          p.fill(this.color);
          p.ellipse(0, 0, 30, 20);
          
          p.fill(200, 200, 255);
          p.push();
          p.rotate(p.sin(this.wingAngle) * 0.5);
          p.ellipse(-15, -10, 20, 10);
          p.ellipse(15, -10, 20, 10);
          p.pop();
          
          this.pollen.forEach(() => {
            let angle = p.random(p.TWO_PI);
            let radius = p.random(10, 15);
            p.fill("orange");
            p.circle(p.cos(angle) * radius, p.sin(angle) * radius, 5);
          });
          p.pop();
        }
        
        update() {
          if (this.flocking) {
            this.flockingBehavior();
          } else {
            this.autonomousMovement();
          }
        }
        
        autonomousMovement() {
          if (!this.full && !this.separating && !this.bindTime) {
            if (!this.targetFlower || this.targetFlower.pollen.length === 0) {
              this.findTargetFlower();
            }
            
            if (this.targetFlower) {
              let direction = window.p5.Vector.sub(this.targetFlower.pos, this.pos).normalize();
              this.pos.add(direction.mult(2));
              
              let distance = window.p5.Vector.dist(this.pos, this.targetFlower.pos);
              if (distance < interactionDistance) {
                this.targetFlower.transferPollen(this);
                if (this.bindTime === null) {
                  this.bindTime = p.millis();
                  this.targetFlower.bindTime = p.millis();
                }
              }
            } else {
              this.wander();
            }
          } else {
            if (this.targetFlower) {
              this.targetFlower.updateSeparation(this);
            }
          }
          
          this.wingAngle += 0.2;
          this.stayWithinBounds();
        }
        
        wander() {
          this.wanderAngle += p.random(-0.3, 0.3);
          let wanderForce = p.createVector(p.cos(this.wanderAngle), p.sin(this.wanderAngle));
          wanderForce.mult(1.5);
          this.velocity.add(wanderForce);
          this.velocity.limit(3);
          this.pos.add(this.velocity);
        }
        
        flockingBehavior() {
          let targets = [];
          flowers.forEach(flower => {
            if (flower.pollen.length > 0) {
              targets.push(flower.pos);
            }
          });
          targets.push(p.createVector(p.random(p.width), p.random(p.height)));
          
          if (targets.length > 0) {
            let target = p.random(targets);
            let desired = window.p5.Vector.sub(target, this.pos);
            desired.normalize();
            desired.mult(2);
            let steer = window.p5.Vector.sub(desired, this.velocity);
            steer.limit(0.1);
            this.velocity.add(steer);
            this.pos.add(this.velocity);
          }
          
          this.wingAngle += 0.2;
          this.stayWithinBounds();
          this.checkFlowerInteractions();
        }
        
        checkFlowerInteractions() {
          if (!this.full && !this.separating && !this.bindTime) {
            let targetFlower = flowers.find(
              (flower) =>
                flower.pollen.length > 0 &&
                window.p5.Vector.dist(this.pos, flower.pos) < interactionDistance
            );
            
            if (targetFlower) {
              targetFlower.transferPollen(this);
              if (this.bindTime === null) {
                this.bindTime = p.millis();
                targetFlower.bindTime = p.millis();
              }
            }
          }
        }
        
        findTargetFlower() {
          let availableFlowers = flowers.filter((flower) => flower.pollen.length > 0);
          if (availableFlowers.length > 0) {
            this.targetFlower = p.random(availableFlowers);
          } else {
            this.targetFlower = null;
          }
        }
        
        stayWithinBounds() {
          let margin = 50;
          if (this.pos.x < margin) {
            this.velocity.x = p.abs(this.velocity.x);
            this.pos.x = margin;
          }
          if (this.pos.x > p.width - margin) {
            this.velocity.x = -p.abs(this.velocity.x);
            this.pos.x = p.width - margin;
          }
          if (this.pos.y < margin) {
            this.velocity.y = p.abs(this.velocity.y);
            this.pos.y = margin;
          }
          if (this.pos.y > p.height - margin) {
            this.velocity.y = -p.abs(this.velocity.y);
            this.pos.y = p.height - margin;
          }
        }
      }
      
      const updateEntities = () => {
        flowers.forEach((flower, index) => {
          if (insects[index]) {
            flower.update(insects[index]);
          }
        });
        
        insects.forEach((insect) => {
          insect.update();
        });
      };
      
      const drawEntities = () => {
        flowers.forEach((flower) => {
          flower.draw();
        });
        insects.forEach((insect) => {
          insect.draw();
        });
      };
      
      const displayPollenCounts = () => {
        p.fill(255, 255, 255, 200);
        p.textSize(12);
        let y = 60;
        
        for (let i = 0; i < Math.min(3, flowers.length); i++) {
          let flower = flowers[i];
          p.text(
            `Flower ${i + 1}: ${flower.pollen.filter((pollenItem) => !pollenItem.onInsect).length} pollen`,
            20,
            y + i * 20
          );
        }
        
        for (let i = 0; i < Math.min(3, insects.length); i++) {
          let insect = insects[i];
          p.text(
            `Insect ${i + 1}: ${insect.pollen.length} pollen`,
            200,
            y + i * 20
          );
        }
        
        p.text(`Total Flowers: ${flowers.length}`, 20, y + 80);
        p.text(`Total Insects: ${insects.length}`, 200, y + 80);
      };
    });
  };
  
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: '#000',
      cursor: 'none',
      overflow: 'hidden'
    }}>
      <div style={{
        position: 'absolute',
        top: '20px',
        right: '20px',
        color: 'rgba(255, 255, 255, 0.7)',
        fontFamily: 'Arial, sans-serif',
        fontSize: '14px',
        zIndex: 1000,
        background: 'rgba(0, 0, 0, 0.3)',
        padding: '10px',
        borderRadius: '5px'
      }}>
        <div>Pollination Simulation</div>
        <div>{formatTime(elapsed)}</div>
      </div>
      
      {showExitHint && (
        <div style={{
          position: 'absolute',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          color: 'rgba(255, 255, 255, 0.5)',
          fontFamily: 'Arial, sans-serif',
          fontSize: '12px',
          textAlign: 'center',
          transition: 'opacity 0.5s ease'
        }}>
          Click anywhere or press any key to exit screensaver
        </div>
      )}
      
      <div ref={canvasRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};

export default Screensaver;