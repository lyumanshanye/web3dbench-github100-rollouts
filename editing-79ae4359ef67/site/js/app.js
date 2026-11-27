		if ( ! Detector.webgl ) Detector.addGetWebGLMessage();

		var SCREEN_WIDTH = window.innerWidth;
		var SCREEN_HEIGHT = window.innerHeight;

		var container, stats;

		var camera, scene, renderer;

		var light, pointLight, ambientLight;

		var meta, metaMat, resolution, numBlobs;

		var metaStand, standMat;

		var time = 0;
		var FIXED_DT = 1 / 60;
		var lastBallCount = 0;
		var lastBalls = [];

		var metaController = {
			
			//Metaball simulation
			speed: 1.0,
			numBlobs: 10,
			resolution: 50,
			isolation: 80,
			paused: false,

			//Camera control
			cameraRotate: function(){
				if(controls.autoRotate){
					controls.autoRotate = false;
				} else {
					controls.autoRotate = true;
				}
			},

			cameraReset: function(){
				camera.position.set( 0, 0, 5000 );
				controls.target.set( 0, 0, 0 );
				controls.autoRotate = false;
				controls.update();
			},

			//Metaball material
			metaColor: "#000000",
			metaSpec: "#888888",
			metaShine: 250,

			standColor: "#000000",
			standSpec: "#FFD700",
			standShine: 250
		}


		//When the window loads run the init scene which will trigger rendering once models load
		window.onload = function(){

			init();

		}

		

		function init() {

			container = document.getElementById( 'container' );

			// CAMERA
			camera = new THREE.PerspectiveCamera( 45, SCREEN_WIDTH / SCREEN_HEIGHT, 1, 100000 );
			camera.position.set( 0, 0, 5000 );

			// SCENE
			scene = new THREE.Scene();

			//META STAND
			var loader = new THREE.JSONLoader();

			loader.load(
				'assets/models/meta_stand_geo.json',
				//Load the model
				function ( geometry, materials ) {
					standMat = new THREE.MeshPhongMaterial( { color: 0x000000, specular: 0xFFD700, shininess: 250 } )
					var object = new THREE.Mesh( geometry, standMat );
					metaStand = object;
					metaStand.scale.set(400,400,400);
					metaStand.position.set(0,-1800,0);
					scene.add( metaStand );
				},    
				// called when download progresses
				function ( loaded, total ) {
					console.log( (Math.round(loaded / total * 100)) + '% loaded' );
				},

				//  called when download errors
				function ( xhr ) {
					console.warn( 'Could not load the optional meta stand model; continuing without it.', xhr );
				}
			);

			// LIGHTS
			light = new THREE.DirectionalLight( 0xffffff );
			light.position.set( 0.5, 0.5, 1 );
			scene.add( light );

			ambientLight = new THREE.AmbientLight( 0x080808 );
			scene.add( ambientLight );

			// METABALLS
			resolution = 28;
			numBlobs = 10;

			metaMat =  new THREE.MeshPhongMaterial( { color: 0x000000, specular: 0x888888, shininess: 250 } );
			meta = new THREE.MarchingCubes( 50, metaMat, true, true );
			meta.position.set( 0, 700, 0 );
			meta.scale.set( 700, 700, 700 );

			scene.add( meta );

			// RENDERER

			renderer = new THREE.WebGLRenderer();
			renderer.setClearColor( 0xffffff );
			renderer.setPixelRatio( window.devicePixelRatio );
			renderer.setSize( SCREEN_WIDTH, SCREEN_HEIGHT );

			container.appendChild( renderer.domElement );

			renderer.gammaInput = true;
			renderer.gammaOutput = true;

			// CONTROLS

			controls = new THREE.OrbitControls( camera, renderer.domElement );

			controls.autoRotate = true;

			// STATS
			stats = new Stats();
			container.appendChild( stats.dom );


			// EVENTS
			window.addEventListener( 'resize', onWindowResize, false );

			//setup GUI
			setupGui();

			// Start the scene independently of the optional stand model
			container.style.display = "block";
			animate();

		}

		//

		function onWindowResize( event ) {

			camera.aspect = window.innerWidth / window.innerHeight;
			camera.updateProjectionMatrix();

			renderer.setSize( window.innerWidth, window.innerHeight );

		}

		// this controls content of marching cubes voxel field

		function updateCubes( object, time, numblobs ) {

			object.reset();

			// fill the field with some metaballs

			var i, ballx, bally, ballz, subtract, strength;
			var balls = [];

			subtract = 12;
			strength = numblobs > 0 ? 1.2 / ( ( Math.sqrt( numblobs ) - 1 ) / 4 + 1 ) : 0;

			for ( i = 0; i < numblobs; i ++ ) {

				ballx = Math.sin( i + 1.26 * time * ( 1.03 + 0.5 * Math.cos( 0.21 * i ) ) ) * 0.27 + 0.5;
				bally = Math.abs( Math.cos( i + 1.12 * time * Math.cos( 1.22 + 0.1424 * i ) ) ) * 0.27 + 0.5;
				ballz = Math.cos( i + 1.32 * time * 0.1 * Math.sin( ( 0.92 + 0.53 * i ) ) ) * 0.27 + 0.5;

				object.addBall(ballx, bally, ballz, strength, subtract);
				balls.push( { x: ballx, y: bally, z: ballz } );

			}

			lastBallCount = balls.length;
			lastBalls = balls;

		}

		function rebuildField() {

			updateCubes( meta, time, metaController.numBlobs );

		}

		function tick() {

			time += FIXED_DT * metaController.speed * 0.5;

		}

		function roundTime( value ) {

			return Number( value.toFixed( 6 ) );

		}

		window.resetSimulation = function() {

			time = 0;
			metaController.paused = true;
			if ( meta ) meta.reset();
			rebuildField();

		};

		window.simulateSteps = function( n ) {

			var steps = Math.max( 0, Math.floor( Number( n ) ) );

			for ( var i = 0; i < steps; i ++ ) tick();

			rebuildField();

			return roundTime( time );

		};

		window.log_stat = function() {

			var balls = lastBalls.map( function( ball ) {

				return {
					x: ball.x,
					y: ball.y,
					z: ball.z,
					worldX: ( 2 * ball.x - 1 ) * 700,
					worldY: 700 + ( 2 * ball.y - 1 ) * 700,
					worldZ: ( 2 * ball.z - 1 ) * 700
				};

			} );

			return {
				time: roundTime( time ),
				speed: metaController.speed,
				numBlobs: metaController.numBlobs === 0 ? 0 : metaController.numBlobs,
				resolution: meta.resolution,
				isolation: meta.isolation,
				paused: metaController.paused,
				ballCount: lastBallCount,
				balls: balls,
				bounds: {
					min: { x: -700, y: 0, z: -700 },
					max: { x: 700, y: 1400, z: 700 }
				},
				camera: {
					x: camera.position.x,
					y: camera.position.y,
					z: camera.position.z
				}
			};

		};


		function animate() {

			requestAnimationFrame( animate );

			render();

			stats.update();

		}

		function render() {

			if ( ! metaController.paused ) tick();

			controls.update( FIXED_DT );

			// Metaball simulation GUI
			if ( metaController.resolution !== resolution ) {

				resolution = metaController.resolution;
				meta.init( Math.floor( resolution ) );

			}

			if ( metaController.isolation !== meta.isolation ) {

				meta.isolation = metaController.isolation;

			}

			//Metaball Material GUI
			metaMat.color = new THREE.Color(metaController.metaColor);
			metaMat.specular = new THREE.Color(metaController.metaSpec);

			if(metaMat.shininess !== metaController.metaShine){
				metaMat.shininess = metaController.metaShine;
			}

			//Stand material GUI
			if ( standMat ) {

				standMat.color = new THREE.Color(metaController.standColor);
				standMat.specular = new THREE.Color(metaController.standSpec);

				if(standMat.shininess !== metaController.standShine){
					standMat.shininess = metaController.standShine;
				}

			}

			rebuildField();

				renderer.clear();
				renderer.render( scene, camera );

		}

		function setupGui(){
			var gui = new dat.GUI();

			var h = gui.addFolder("Camera");
			h.add(metaController, "cameraRotate");
			h.add(metaController, "cameraReset");

			var h = gui.addFolder("Metaballs");
			h.add(metaController, "speed", 0.0, 10.0);
			h.add(metaController, "numBlobs", 0, 20);
			h.add(metaController, "resolution", 50, 100);
			h.add(metaController, "isolation", 50, 450);
			h.add(metaController, "paused");

			var h = gui.addFolder("Meta Material");
			h.addColor(metaController, "metaColor");
			h.addColor(metaController, "metaSpec");
			h.add(metaController, "metaShine", 0, 250);

			var h = gui.addFolder("Stand Material");
			h.addColor(metaController, "standColor");
			h.addColor(metaController, "standSpec");
			h.add(metaController, "standShine", 0, 250);
		}