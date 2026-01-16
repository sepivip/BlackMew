/**
 * BlackMew - Premium Coffee Shop
 * WebGL Background with Dither/Grain Shader + GSAP Animations
 */

(function() {
    'use strict';

    // ============================================
    // WebGL Setup with Three.js
    // ============================================

    let scene, camera, renderer, material, mesh;
    let startTime = Date.now();
    let animationId;
    const canvas = document.getElementById('webgl-canvas');
    const fallback = document.getElementById('fallback-bg');

    // Check WebGL availability
    function isWebGLAvailable() {
        try {
            const testCanvas = document.createElement('canvas');
            return !!(window.WebGLRenderingContext &&
                (testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl')));
        } catch (e) {
            return false;
        }
    }

    // Vertex Shader
    const vertexShader = `
        varying vec2 vUv;

        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `;

    // Fragment Shader with Dither/Grain Effect
    const fragmentShader = `
        precision highp float;

        uniform float uTime;
        uniform vec2 uResolution;
        uniform vec2 uMouse;

        varying vec2 vUv;

        // Color palette - warm coffee tones
        const vec3 colorDeepBlack = vec3(0.039, 0.035, 0.031);
        const vec3 colorDarkBrown = vec3(0.102, 0.082, 0.071);
        const vec3 colorWarmBrown = vec3(0.180, 0.140, 0.110);
        const vec3 colorGold = vec3(0.768, 0.655, 0.490);
        const vec3 colorCream = vec3(0.961, 0.941, 0.910);

        // Pseudo-random function
        float random(vec2 st) {
            return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
        }

        // Noise function for organic movement
        float noise(vec2 st) {
            vec2 i = floor(st);
            vec2 f = fract(st);

            float a = random(i);
            float b = random(i + vec2(1.0, 0.0));
            float c = random(i + vec2(0.0, 1.0));
            float d = random(i + vec2(1.0, 1.0));

            vec2 u = f * f * (3.0 - 2.0 * f);

            return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
        }

        // Fractal Brownian Motion for complex organic patterns
        float fbm(vec2 st) {
            float value = 0.0;
            float amplitude = 0.5;
            float frequency = 1.0;

            for (int i = 0; i < 5; i++) {
                value += amplitude * noise(st * frequency);
                frequency *= 2.0;
                amplitude *= 0.5;
            }

            return value;
        }

        // Ordered dithering matrix (Bayer 4x4)
        float bayerDither(vec2 position) {
            int x = int(mod(position.x, 4.0));
            int y = int(mod(position.y, 4.0));
            int index = x + y * 4;

            float matrix[16];
            matrix[0] = 0.0/16.0;    matrix[1] = 8.0/16.0;    matrix[2] = 2.0/16.0;    matrix[3] = 10.0/16.0;
            matrix[4] = 12.0/16.0;   matrix[5] = 4.0/16.0;    matrix[6] = 14.0/16.0;   matrix[7] = 6.0/16.0;
            matrix[8] = 3.0/16.0;    matrix[9] = 11.0/16.0;   matrix[10] = 1.0/16.0;   matrix[11] = 9.0/16.0;
            matrix[12] = 15.0/16.0;  matrix[13] = 7.0/16.0;   matrix[14] = 13.0/16.0;  matrix[15] = 5.0/16.0;

            // Unroll loop for WebGL 1.0 compatibility
            float result = 0.0;
            if (index == 0) result = matrix[0];
            else if (index == 1) result = matrix[1];
            else if (index == 2) result = matrix[2];
            else if (index == 3) result = matrix[3];
            else if (index == 4) result = matrix[4];
            else if (index == 5) result = matrix[5];
            else if (index == 6) result = matrix[6];
            else if (index == 7) result = matrix[7];
            else if (index == 8) result = matrix[8];
            else if (index == 9) result = matrix[9];
            else if (index == 10) result = matrix[10];
            else if (index == 11) result = matrix[11];
            else if (index == 12) result = matrix[12];
            else if (index == 13) result = matrix[13];
            else if (index == 14) result = matrix[14];
            else result = matrix[15];

            return result;
        }

        // Film grain effect
        float grain(vec2 st, float time) {
            return random(st + fract(time * 0.01)) * 0.15;
        }

        void main() {
            vec2 uv = vUv;
            vec2 pixelCoord = gl_FragCoord.xy;

            // Aspect ratio correction
            float aspect = uResolution.x / uResolution.y;
            vec2 st = uv;
            st.x *= aspect;

            // Time-based animation (slow, subtle)
            float time = uTime * 0.15;

            // Create flowing organic background
            vec2 flowOffset = vec2(
                fbm(st * 1.5 + time * 0.3),
                fbm(st * 1.5 + time * 0.2 + 100.0)
            ) * 0.3;

            float n1 = fbm(st * 2.0 + flowOffset);
            float n2 = fbm(st * 3.0 - flowOffset * 0.5 + time * 0.1);
            float n3 = fbm(st * 1.0 + time * 0.05);

            // Combine noise layers
            float pattern = n1 * 0.5 + n2 * 0.3 + n3 * 0.2;

            // Create subtle light source effect (top-left warm glow)
            vec2 lightPos = vec2(0.2, 0.8);
            float lightDist = distance(uv, lightPos);
            float lightIntensity = 1.0 - smoothstep(0.0, 1.2, lightDist);
            lightIntensity = pow(lightIntensity, 2.0) * 0.4;

            // Secondary light (subtle golden accent)
            vec2 light2Pos = vec2(0.7 + sin(time * 0.5) * 0.1, 0.3);
            float light2Dist = distance(uv, light2Pos);
            float light2Intensity = 1.0 - smoothstep(0.0, 0.8, light2Dist);
            light2Intensity = pow(light2Intensity, 3.0) * 0.15;

            // Mix colors based on pattern and lights
            vec3 baseColor = mix(colorDeepBlack, colorDarkBrown, pattern);
            baseColor = mix(baseColor, colorWarmBrown, lightIntensity);
            baseColor = mix(baseColor, colorGold, light2Intensity * pattern);

            // Add subtle vignette
            float vignette = 1.0 - smoothstep(0.4, 1.4, length(uv - 0.5) * 1.5);
            vignette = pow(vignette, 0.8);
            baseColor *= vignette;

            // Apply dithering for smooth gradients
            float dither = bayerDither(pixelCoord);

            // Convert to grayscale for dither calculation
            float luminance = dot(baseColor, vec3(0.299, 0.587, 0.114));
            float ditherAmount = 0.03;
            baseColor += (dither - 0.5) * ditherAmount;

            // Add film grain
            float grainValue = grain(pixelCoord * 0.5, uTime);
            baseColor += (grainValue - 0.075) * 0.4;

            // Subtle color grading - warm shadows, slightly cooler highlights
            baseColor.r += 0.02;
            baseColor.b -= 0.01;

            // Ensure we don't go below pure black or above white
            baseColor = clamp(baseColor, 0.0, 1.0);

            gl_FragColor = vec4(baseColor, 1.0);
        }
    `;

    // Mouse position tracking
    let mouseX = 0.5;
    let mouseY = 0.5;

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX / window.innerWidth;
        mouseY = 1.0 - (e.clientY / window.innerHeight);
    });

    // Initialize Three.js
    function initWebGL() {
        if (!isWebGLAvailable()) {
            console.log('WebGL not available, using fallback');
            fallback.classList.add('active');
            return false;
        }

        try {
            scene = new THREE.Scene();
            camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

            renderer = new THREE.WebGLRenderer({
                canvas: canvas,
                antialias: false,
                alpha: false
            });
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

            // Create shader material
            material = new THREE.ShaderMaterial({
                vertexShader: vertexShader,
                fragmentShader: fragmentShader,
                uniforms: {
                    uTime: { value: 0.0 },
                    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
                    uMouse: { value: new THREE.Vector2(0.5, 0.5) }
                }
            });

            // Create fullscreen quad
            const geometry = new THREE.PlaneGeometry(2, 2);
            mesh = new THREE.Mesh(geometry, material);
            scene.add(mesh);

            return true;
        } catch (e) {
            console.error('WebGL initialization failed:', e);
            fallback.classList.add('active');
            return false;
        }
    }

    // Animation loop
    function animate() {
        animationId = requestAnimationFrame(animate);

        const elapsed = (Date.now() - startTime) / 1000;
        material.uniforms.uTime.value = elapsed;
        material.uniforms.uMouse.value.set(mouseX, mouseY);

        renderer.render(scene, camera);
    }

    // Handle resize
    function onResize() {
        if (!renderer) return;

        const width = window.innerWidth;
        const height = window.innerHeight;

        renderer.setSize(width, height);
        material.uniforms.uResolution.value.set(width, height);
    }

    window.addEventListener('resize', onResize);

    // Start WebGL
    if (initWebGL()) {
        animate();
    }


    // ============================================
    // GSAP Animations
    // ============================================

    gsap.registerPlugin(ScrollTrigger);

    // Hero animations on load
    function initHeroAnimations() {
        const tl = gsap.timeline({ delay: 0.5 });

        tl.to('.hero-subtitle', {
            opacity: 1,
            y: 0,
            duration: 1,
            ease: 'power3.out'
        })
        .to('.title-line', {
            opacity: 1,
            y: 0,
            duration: 1.2,
            stagger: 0.15,
            ease: 'power3.out'
        }, '-=0.6')
        .to('.hero-description', {
            opacity: 1,
            y: 0,
            duration: 1,
            ease: 'power3.out'
        }, '-=0.8')
        .to('.hero-cta', {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: 'power3.out'
        }, '-=0.6')
        .to('.hero-scroll-indicator', {
            opacity: 1,
            duration: 1,
            ease: 'power2.out'
        }, '-=0.4');
    }

    // Section reveal animations
    function initScrollAnimations() {
        // Section headers
        gsap.utils.toArray('.section-header').forEach(header => {
            gsap.from(header, {
                scrollTrigger: {
                    trigger: header,
                    start: 'top 80%',
                    toggleActions: 'play none none reverse'
                },
                opacity: 0,
                y: 50,
                duration: 1,
                ease: 'power3.out'
            });
        });

        // Story section
        gsap.from('.story-text p', {
            scrollTrigger: {
                trigger: '.story-text',
                start: 'top 75%',
                toggleActions: 'play none none reverse'
            },
            opacity: 0,
            y: 30,
            duration: 0.8,
            stagger: 0.2,
            ease: 'power3.out'
        });

        gsap.from('.stat', {
            scrollTrigger: {
                trigger: '.story-stats',
                start: 'top 80%',
                toggleActions: 'play none none reverse'
            },
            opacity: 0,
            y: 30,
            duration: 0.8,
            stagger: 0.15,
            ease: 'power3.out'
        });

        // Menu items
        gsap.from('.menu-item', {
            scrollTrigger: {
                trigger: '.menu-grid',
                start: 'top 75%',
                toggleActions: 'play none none reverse'
            },
            opacity: 0,
            y: 40,
            duration: 0.8,
            stagger: 0.1,
            ease: 'power3.out'
        });

        // Experience features
        gsap.from('.feature', {
            scrollTrigger: {
                trigger: '.experience-features',
                start: 'top 75%',
                toggleActions: 'play none none reverse'
            },
            opacity: 0,
            x: 30,
            duration: 0.8,
            stagger: 0.15,
            ease: 'power3.out'
        });

        // Visit info
        gsap.from('.visit-info > div', {
            scrollTrigger: {
                trigger: '.visit-info',
                start: 'top 80%',
                toggleActions: 'play none none reverse'
            },
            opacity: 0,
            y: 30,
            duration: 0.8,
            stagger: 0.1,
            ease: 'power3.out'
        });
    }

    // Smooth scroll for navigation
    function initSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function(e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    gsap.to(window, {
                        duration: 1.2,
                        scrollTo: {
                            y: target,
                            offsetY: 0
                        },
                        ease: 'power3.inOut'
                    });
                }
            });
        });
    }

    // Parallax effect on scroll
    function initParallax() {
        gsap.to('.hero-content', {
            scrollTrigger: {
                trigger: '.hero',
                start: 'top top',
                end: 'bottom top',
                scrub: 1
            },
            y: 150,
            opacity: 0,
            ease: 'none'
        });
    }

    // Initialize all animations when DOM is ready
    document.addEventListener('DOMContentLoaded', () => {
        initHeroAnimations();
        initScrollAnimations();
        initSmoothScroll();
        initParallax();
    });

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
        if (animationId) {
            cancelAnimationFrame(animationId);
        }
    });

})();
