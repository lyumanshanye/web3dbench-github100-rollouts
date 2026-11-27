/*
      | |               
  ___ | | ___   _ _ __  
 / _ \| |/ / | | | '_ \ 
| (_) |   <| |_| | |_) |
 \___/|_|\_\\__, | .__/ 
             __/ | |    
            |___/|_|    

Gestural 3D Modeling
         with Leap Motion

*/




//User variables

var triangleMode = true; // <- By default we can only creates triangles (3 vertices mesh). Change to false for more complex shapes
var proxVal = 180;


// Visual variables

var cube;
var maincolor = new THREE.Color( 0x444444 );

var container, stats;


// Camera variables

var camera, controls, scene, renderer;
var sceneState;
var cameraRight;

var cameraControls;
var lastControlsIndex = -1,
  controlsIndex = -1,
  index = -1;

var cross;


//Leap variables
var clock, geometry, material, mesh, controller, hands = [];

var SCENE_SIZE = 1000;
var activeFinger = new THREE.Vector3( 0, 0, 0 );
var leftHandId, rightHandId;



init();
animate();


//ajout de nouveaux points
var activeTriangle;
var activeLine;
var countPoints = -1;
var initComplete = false;
var animationReady = false;
var previewFinger;

function init() {

if (!Detector.webgl) Detector.addGetWebGLMessage();


  ///////////////////////////////////////////////////////////////////////////////////////
  //        BASE SETTINGS
  ///////////////////////////////////////////////////////////////////////////////////////
  
  scene = new THREE.Scene();


  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 10000);
    camera.position.z = SCENE_SIZE * 2;
    camera.position.y = 1000;
    camera.lookAt(scene.position);


  cameraRight = new THREE.PerspectiveCamera(45, 1, 1, 10000);
    cameraRight.position.x = 2000;
    cameraRight.position.y = 0;
    cameraRight.position.z = 0;
    cameraRight.lookAt(new THREE.Vector3(0,0,0));

  cameraTop = new THREE.PerspectiveCamera(45, 1, 1, 10000);
    cameraTop.position.x = 0;
    cameraTop.position.y = 2000;
    cameraTop.position.z = 0;
    cameraTop.rotation.z= THREE.Math.PI;
    cameraTop.rotation.x= THREE.Math.PI;
    cameraTop.rotation.y= THREE.Math.PI;
    cameraTop.lookAt(new THREE.Vector3(0,0,-1));




  //Leap Controls
  cameraControls = new THREE.LeapCameraControls(camera);

  cameraControls.rotateEnabled = true;
  cameraControls.rotateSpeed = 2;
  cameraControls.rotateHands = 1;
  cameraControls.rotateFingers = [3, 3];

  cameraControls.zoomEnabled = true;
  cameraControls.zoomSpeed = 4;
  cameraControls.zoomHands = 1;
  cameraControls.zoomFingers = [5, 6];
  cameraControls.zoomMin = 50;
  cameraControls.zoomMax = 2000;

  cameraControls.panEnabled = false;
  cameraControls.panSpeed = 2;
  cameraControls.panHands = 2;
  cameraControls.panFingers = [10, 12];
  cameraControls.panRightHanded = false; // for left-handed person


  // Mouse Controls
  controls = new THREE.TrackballControls(camera);

  controls.rotateSpeed = 1.0;
  controls.zoomSpeed = 1.2;
  controls.panSpeed = 0.8;
  controls.noZoom = false;
  controls.noPan = false;
  controls.staticMoving = true;
  controls.dynamicDampingFactor = 0.3;
  controls.keys = [65, 83, 68];
  controls.addEventListener('change', render);



  ///////////////////////////////////////////////////////////////////////////////////////
  //        BASE SETTINGS
  ///////////////////////////////////////////////////////////////////////////////////////

  /*
  var whiteLine = new THREE.LineBasicMaterial({
        color: 0x0000ff,
        linewidth: 10
    });
  whiteLine.linewidth = 10;


    var geometry2 = new THREE.Geometry();
    geometry2.vertices.push(new THREE.Vector3(-100, 0, 0));
    geometry2.vertices.push(new THREE.Vector3(0, 100, 0));
    geometry2.vertices.push(new THREE.Vector3(100, 0, 0));

    var line = new THREE.Line(geometry2, material);

scene.add(line);
*/




  ///////////////////////////////////////////////////////////////////////////////////////
  //        MATERIALS
  ///////////////////////////////////////////////////////////////////////////////////////


  var matBlue = new THREE.MeshPhongMaterial({
    color: 0x025D8C,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9
  });

  var matOrange = new THREE.MeshPhongMaterial({
    color: 0x038fd7
   // side: THREE.DoubleSide,
  //  transparent: true,
  //  opacity: 0.8
  });

  var matRed = new THREE.MeshPhongMaterial({
   // color: 0xC6010A,
    color: 0xFF010A,
    transparent: true,
    opacity: 0.8
  });

  var matWhite = new THREE.MeshPhongMaterial({
    color: 0xFFFFFF,
   // side: THREE.DoubleSide,
   // transparent: true,
    opacity: 0.8
  });

  var matGreen = new THREE.MeshPhongMaterial({
    color: 0x00cc00,
 //   transparent: true,
    opacity: 0.8
  });

  var matYellow = new THREE.MeshPhongMaterial({
    color: 0xFFD700
  //  transparent: true,
  //  opacity: 0.8
  });

  var matLightGrey = new THREE.MeshPhongMaterial({
    color: 0xAAAAAA,
    transparent: true,
    opacity: 0.8
  });


  var matDarkGrey = new THREE.MeshPhongMaterial({
    color: 0x222222,
    transparent: true,
    opacity: 0.9
  });






  // Arrows

  var origin = new THREE.Vector3(0, 0, 0);

  coords1 = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), origin, 175, 0xDC0000);
  coords2 = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), origin, 175, 0x1C1CDF);
  coords3 = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), origin, 175, 0x00E800);
  scene.add(coords1);
  scene.add(coords2);
  scene.add(coords3);




  ///////////////////////////////////////////////////////////////////////////////////////
  //        SCENE
  ///////////////////////////////////////////////////////////////////////////////////////


  addGrid(1000, 100, 0x888888, 1);

  addLights();



  //cube = new THREE.Mesh(new THREE.CubeGeometry(200, 200, 200), new THREE.MeshNormalMaterial());
 //     scene.add(cube);




  ///////////////////////////////////////////////////////////////////////////////////////
  //        TRIANGLE CREATION  **  if triangleMode = true
  ///////////////////////////////////////////////////////////////////////////////////////


  //
  //To do : Add a point on a tap or a double tap ?
  //


  var pointArray = new Array(); // a utilise si je veux sauvegarder
  var trianglesArray = new Array(); // "  var countTriangles;

  var pointA, pointB, pointC;

  var proxVal = 180;

  var sphereArray = new Array();




  ////// Geometry for triangles an line
  var geom = new THREE.Geometry();

  geom.vertices.push(new THREE.Vector3(0, 0, 0));
  geom.vertices.push(new THREE.Vector3(0, 0, 0));
  geom.vertices.push(new THREE.Vector3(0, 0, 0));

  geom.faces.push(new THREE.Face3(0, 1, 2));
  geom.computeFaceNormals();
  activeTriangle = new THREE.Mesh(geom, matBlue);

  scene.add(activeTriangle);




  var geomLine = new THREE.Geometry();

  geomLine.vertices.push(new THREE.Vector3(0, 0, 0));
  geomLine.vertices.push(new THREE.Vector3(0, 0, 0));

  activeLine = new THREE.Line(geomLine, new THREE.LineBasicMaterial({
    color: 0x66cafd
  }));

  scene.add(activeLine);





  var placementVertices = [];
  var trianglePoints = [];
  var vertexSpheres = [];
  var snappedCount = 0;
  var triangleCount = 0;

  sceneState = {
    pointArray: pointArray,
    sphereArray: sphereArray,
    trianglesArray: trianglesArray,
    placementVertices: placementVertices,
    trianglePoints: trianglePoints,
    vertexSpheres: vertexSpheres,
    placePoint: placePoint,
    getTriangleCount: function () { return triangleCount; },
    getSnappedCount: function () { return snappedCount; },
    reset: function () {
      trianglesArray.concat(vertexSpheres).forEach(function (object) {
        scene.remove(object);
        if (object.parent) object.parent.remove(object);
      });
      pointArray.length = 0;
      sphereArray.length = 0;
      placementVertices.length = 0;
      trianglePoints.length = 0;
      vertexSpheres.length = 0;
      countPoints = -1;
      snappedCount = 0;
      triangleCount = 0;
      animationReady = true;
      pointA = pointB = pointC = undefined;
      activeLine.geometry.vertices[0].set(0, 0, 0);
      activeLine.geometry.vertices[1].set(0, 0, 0);
      activeLine.geometry.verticesNeedUpdate = true;
      activeTriangle.geometry.vertices[0].set(0, 0, 0);
      activeTriangle.geometry.vertices[1].set(0, 0, 0);
      activeTriangle.geometry.vertices[2].set(0, 0, 0);
      activeTriangle.geometry.verticesNeedUpdate = true;
      activeTriangle.geometry.computeFaceNormals();
    }
  };

  function createPoint() {
    return placePoint(activeFinger);
  }

  function placePoint(position) {

    var smallId; // change at each new point.
    var placement = position.clone();
    var triangleCreated = false;

    countPoints++;

    smallId = proximity(placement, proxVal);
    if (smallId !== false) {
      snappedCount++;
      placement = pointArray[smallId].clone();
    }

    pointArray.push(placement);
    placementVertices.push(placement.clone());
    trianglePoints.push(placement.clone());

    switch (countPoints % 3) {
      case 0:
        pointA = placement;

        if (smallId !== false) {
          sphereArray[smallId].material = matRed;
        } else {
          createSphere(pointA); // else create a new sphere
        }
        activeLine.geometry.vertices[0] = pointA.clone();

        break;

      case 1:
        pointB = placement;

        if (smallId !== false) {
          sphereArray[smallId].material = matRed;
        } else {
          createSphere(pointB);
        }
        activeLine.geometry.vertices[0] = activeLine.geometry.vertices[1] = new THREE.Vector3(0, 0, 0);
        activeTriangle.geometry.vertices[0] = pointA.clone();
        activeTriangle.geometry.vertices[1] = pointB.clone();

        break;

      case 2:
        pointC = placement;

        if (smallId !== false) {
          sphereArray[smallId].material = matRed;
        } else {
          createSphere(pointC);
        }

        createTriangle(pointA, pointB, pointC);
        triangleCreated = true;
        break;

      default:
        break;
    } // fin switch

    return {
      index: countPoints,
      snapped: smallId !== false,
      vertex: placement.toArray(),
      triangleCreated: triangleCreated
    };
  }


  //function to determine the nearest value

  function proximity(vect, val) {

    var smallest = 2000;
    var smallId = false;

    for (var i = 0; i < pointArray.length - 1; i++) { // explore prior placements, not the new one
      if (vect.distanceTo(pointArray[i]) < val && vect.distanceTo(pointArray[i]) < smallest) { // if smaller than the dist, the last smallest and not himself
        smallest = vect.distanceTo(pointArray[i]); // store the smallest
        smallId = i;

      }
      //  console.log('point ' +i + ', dist '  + vect.distanceTo(pointArray[i]) +' | small id ' + smallId + ', snallest dist ' + smallest);

    }
    return smallId; //return the id else, return false
  }




  function createTriangle(pointA, pointB, pointC) {


    activeTriangle.geometry.vertices[0] =
      activeTriangle.geometry.vertices[1] =
      activeTriangle.geometry.vertices[2] = new THREE.Vector3(0, 0, 0);

    var geom = new THREE.Geometry();


    geom.vertices.push(pointA.clone());
    geom.vertices.push(pointB.clone());
    geom.vertices.push(pointC.clone());

    geom.faces.push(new THREE.Face3(0, 1, 2));
    geom.computeFaceNormals();

    var object = new THREE.Mesh(geom, matBlue);
    object.userData.okypTriangle = true;
    object.geometry.verticesNeedUpdate = true;


    scene.add(object);
    triangleCount++;

    sphereArray.forEach(function(sphere) {
      sphere.material = matWhite;
      sphere.material.needsUpdate = true;
    });



  }

  function createSphere(point) {

    var sphermesh = new THREE.Mesh(new THREE.SphereGeometry(10, 8, 8), matRed);
    sphermesh.position = point.clone();
    sphermesh.userData.okypVertex = true;
    scene.add(sphermesh);

  vertexSpheres.push(sphermesh);

  if(triangleMode) sphereArray.push(sphermesh);
  else sphereMeshArray.push(sphermesh);


  }





  ///////////////////////////////////////////////////////////////////////////////////////
  //        MESH CREATION  **  if triangleMode = false
  ///////////////////////////////////////////////////////////////////////////////////////

  ////// Geometry for triangles an line
  //
  //Ce que je dois faire pour que ça marche : créer a chaque nouveau point a partir de 3 un nouveau mesh, qui prend en identité le premier point , le courant et le dernier
  //
  //

  var geom2 = new THREE.Geometry();

for(var i = 0; i < 20; i++) {
    geom2.vertices.push(new THREE.Vector3(0, 0, 0));
}


    geom2.faces.push(new THREE.Face3(0, 1, 2));
  //geom2.computeFaceNormals();
  activeMesh = new THREE.Mesh(geom2, matBlue);

  scene.add(activeMesh);





  var pointMeshArray = new Array();
  var pointAllArray = new Array();
  var sphereMeshArray = new Array();



  function createPointMesh() {


    var smallid;

    pointMeshArray.push(activeFinger);
    pointAllArray.push(activeFinger);

    var currentpoint = pointMeshArray[pointMeshArray.length - 1];

    smallId = proximity(currentpoint, proxVal);

    if (smallId !== false) {

      currentpoint = pointAllArray[smallId];

      pointAllArray[pointAllArray.length - 1] = activeMesh;
      sphereMeshArray.push(' ');

      sphereMeshArray[smallId].material = matRed;

    } else {
      console.log('new point');
      createSphere(currentpoint);

    }

  //  activeMesh.geometry.vertices[pointMeshArray.length - 1] = currentpoint;
    // ;ethode 1 -- si ca ne marche pas, initialiser des vercies vides et les modifier avec l.id;


    if (pointMeshArray.length > 2) {


      var geom2 = new THREE.Geometry();

      geom2.vertices.push(pointMeshArray[0]);
      geom2.vertices.push(pointMeshArray[pointMeshArray.length - 2]);
      geom2.vertices.push(currentpoint);


      geom2.faces.push(new THREE.Face3(0, 1, 2));

      activseMesh = new THREE.Mesh(geom2, matBlue);
geom2.computeFaceNormals();
      scene.add(activseMesh);



    }

  }
  function proximityMesh(vect, val) {


    var smallest = 2000;
    var smallId = false;

    for (var i = 0; i < pointAllArray.length - 1; i++) { // explore all the points

      if (vect.distanceTo(pointAllArray[i]) < val && vect.distanceTo(pointAllArray[i]) < smallest) {
console.log('proche');
        if(pointAllArray[i] == pointMeshArray[0]) {
          //bingo !
          createComplexMesh();
        }

      // if smaller than the dist, the last smallest and not himself
        smallest = vect.distanceTo(pointArray[i]); // store the smallest
        smallId = i;

      }

    }
    return smallId; //return the id else, return false

}



function createComplexMesh() {

    activeTriangle.geometry.vertices[0] =
      activeTriangle.geometry.vertices[1] =
      activeTriangle.geometry.vertices[2] = new THREE.Vector3(0, 0, 0);

    var geom = new THREE.Geometry();

    for(var i = 0; i<pointMeshArray.length;i++) {
       geom.vertices.push(pointMeshArray[i]);
    }


    geom.faces.push(new THREE.Face3(0, 1, 2));
    geom.computeFaceNormals();

    var object = new THREE.Mesh(geom, matBlue);
    object.geometry.verticesNeedUpdate = true;


    scene.add(object);


     pointMeshArray = [];
}




  ///////////////////////////////////////////////////////////////////////////////////////
  //        DELETE triangle ? ** use two fingers and leap control obj
  ///////////////////////////////////////////////////////////////////////////////////////






  ///////////////////////////////////////////////////////////////////////////////////////
  //        LEAP
  ///////////////////////////////////////////////////////////////////////////////////////

  geometry = new THREE.SphereGeometry(SCENE_SIZE / 30, 8, 8);

  handMaterial = new THREE.MeshBasicMaterial({
    color: 0xFFFFFF,
    side: THREE.DoubleSide
  });

  fingerMaterial = new THREE.MeshBasicMaterial({
    color: 0x00FFFF,
    side: THREE.DoubleSide
  });



  ////////////////////////////
  //Adding hands in the scene
  ///////////////////////////

  for (var i = 0; i < 2; i++) {
    var hand;

    hand = new THREE.Mesh(new THREE.RingGeometry(140, 160, 40, 90, 100, Math.PI * 2), handMaterial);

    // idee deco main : deux double anneaux en plus, pour simuler le poignet

    hand.fingers = [];

    if (hands.length < 2)

      for (var j = 0; j < 5; j++) {

        if (i == 0) var finger = new THREE.Mesh(new THREE.SphereGeometry(20, 8, 8), matGreen);
        //peut changer de mat entre les deux mains
        if (i == 1) var finger = new THREE.Mesh(new THREE.SphereGeometry(20, 8, 8), matWhite);

        finger.position.x = SCENE_SIZE * 1000;
        scene.add(finger);
        hand.fingers.push(finger);

      }
    scene.add(hand);
    hands.push(hand);
  }



  /*



/* // TYPE

console.log("1  " + hands[0].rotation.x);
var vect = new THREE.Vector3( 5, -9, 2 );
//hands[0].rotation.setFromAxisAngle(vect, Math.PI / 2);
console.log("2 " + hands[0].rotation.constructor.toString());
  //Adding "stabilized" result a less reactive interaction

*/

  Leap.loop({
    enableGestures: true
  }, function(frame) {


    /////////////////
    // MAIN 
    /////////////////

    for (var i = 0; i < 2; i++) {
      if (frame.hands[i]) {
        hands[i].position = leapToScene(frame.hands[i].palmPosition);

        hands[i].rotation.x = (90 * Math.PI / 180) - frame.hands[i].palmNormal[2];
        hands[i].rotation.y = frame.hands[i].palmNormal[0];
        hands[i].rotation.z = frame.hands[i].palmNormal[1]; //useless

        leftHandId = frame.hands[0].id;

        if (frame.hands[1]) rightHandId = frame.hands[1].id;



        for (var j = 0; j < 5; j++) {

          if (frame.hands[i].fingers[j]) {

            hands[i].fingers[j].position = leapToScene(frame.hands[i].fingers[j].tipPosition);

            //Change materials -> fingers
            if(frame.hands[0].fingers[4]) {
              hands[0].fingers[j].material = matYellow;
            } else if(frame.hands[0].fingers[3]){
              hands[0].fingers[j].material = matWhite;
            }else  if(frame.hands[0].fingers[2]){
              hands[0].fingers[j].material = matGreen;
            } else if(frame.hands[0].fingers[1]){
               hands[0].fingers[j].material = matWhite;
            }else if(frame.hands[0].fingers[0]){
               hands[0].fingers[j].material = matOrange;
            }

            if (frame.hands[1] && frame.hands[1].fingers[0]) {
              hands[0].fingers[j].material = matOrange;
              activeFinger = leapToScene(frame.hands[1].fingers[0].tipPosition);

               hands[1].fingers[0].material = matRed;

            } else {
                activeFinger = new THREE.Vector3( 0, 0, 0 );
            }

          } else {
            hands[i].fingers[j].position.x = SCENE_SIZE * 1000;

          }
        }
      } else {
        hands[i].position.x = SCENE_SIZE * 1000;
      }


    }

//hands[1].matrix.makeRotationFromEuler(camera.rotation);


    /////////////////
    // CAMERA CONTROL
    /////////////////
    if (index == -1) {
      cameraControls.update(frame);
    } else {
      objectsControls[index].update(frame);
    }

    // custom modifications (here: show coordinate system always on target and light movement)
    coords1.position = cameraControls.target;
    coords2.position = cameraControls.target;
    coords3.position = cameraControls.target;



    /////////////////
    // GESTURE
    /////////////////

    var gestures = frame.gestures,
      circle,
      pointable,
      direction,
      normal;



    if (gestures.length > 0) {
      // In this example we will focus only on the first gesture, for the sake of simplicity
      if (gestures[0].type == 'circle') {
        console.log('circle');
        circle = gestures[0];
        // Get Pointable object
        circle.pointable = frame.pointable(circle.pointableIds[0]);
        // Reset circle gesture variables as nedded, not really necessary in this case
        if (circle.state == 'start') {
          clockwise = true;
        } else if (circle.state == 'update') {
          direction = circle.pointable.direction;
          // Check if pointable exists
          if (direction) {
            normal = circle.normal;
            // Check if product of vectors is going forwards or backwards
            // Since Leap uses a right hand rule system
            // forward is into the screen, while backwards is out of it
            clockwise = Leap.vec3.dot(direction, normal) > 0;
            if (clockwise) {
            //  triangleMode = !triangleMode;
              //Do clockwose stuff
            } else {
              //Do counterclockwise stuff
            }
          }
        }
      } // fin gesture circle


     //The point is created here

      if (gestures[0].type == 'keyTap') {
        if (leftHandId == gestures[0].handIds && activeFinger.x !== 0) {
        // console.log('tapmaingauche');
         if(triangleMode) createPoint();
         else createPointMesh();
        }
      }


    } // fin gesture detection



  }); // fin leap loop



  ///////////////////////////////////////////////////////////////////////////////////////
  //        RENDER
  ///////////////////////////////////////////////////////////////////////////////////////

  renderer = new THREE.WebGLRenderer({
    antialias: true
  });
  renderer.setSize(window.innerWidth, window.innerHeight);




  // transparency cube /////////////////

//renderer.setClearColor( maincolor);
 //renderer.autoClear = false;
 renderer.autoClearColor = maincolor;


  container = document.getElementById('container');
  container.appendChild(renderer.domElement);

  stats = new Stats();
  stats.domElement.style.position = 'absolute';
  stats.domElement.style.top = '0px';
  stats.domElement.style.zIndex = 100;
 // container.appendChild(stats.domElement);


  window.addEventListener('resize', onWindowResize, false);
  initComplete = true;
  animationReady = true;
  previewFinger = new THREE.Vector3(0, 0, 0);



} // fin init()



var mouseDownPosition = null;
  var mousePreview = null;
  var placingFromMouse = false;
  var mouseDragging = false;
  var CLICK_DRAG_TOLERANCE = 5;
  var mouseGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  var mouseRaycaster = new THREE.Raycaster();
  var mousePointer = new THREE.Vector2();

  function mouseToGround(event) {
    var rect = renderer.domElement.getBoundingClientRect();
    mousePointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mousePointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    camera.updateMatrixWorld();
    mouseRaycaster.setFromCamera(mousePointer, camera);
    return mouseRaycaster.ray.intersectPlane(mouseGroundPlane, new THREE.Vector3());
  }

  function clickDistance(event) {
    return Math.sqrt(
      Math.pow(event.clientX - mouseDownPosition.x, 2) +
      Math.pow(event.clientY - mouseDownPosition.y, 2)
    );
  }

  function placeAtMouse(event) {
    var hit = mouseToGround(event);
    if (!hit) return;

    placingFromMouse = false;
    if (triangleMode) sceneState.placePoint(hit);
    else createPointMesh();
  }

  // Capture the press before TrackballControls consumes the canvas event.
  window.addEventListener('mousedown', function (event) {
    if (event.button === 0 && event.target === renderer.domElement) {
      mouseDownPosition = { x: event.clientX, y: event.clientY };
      mouseDragging = false;
    }
  }, true);

  window.addEventListener('mousemove', function (event) {
    if (mouseDownPosition) {
      if (clickDistance(event) >= CLICK_DRAG_TOLERANCE) {
        mouseDragging = true;
        mousePreview = null;
        placingFromMouse = false;
      }
      return;
    }

    if (event.target === renderer.domElement) {
      mousePreview = mouseToGround(event);
      placingFromMouse = true;
    }
  }, true);

  window.addEventListener('mouseup', function (event) {
    if (event.button !== 0 || !mouseDownPosition) return;

    var shouldPlace = !mouseDragging && clickDistance(event) < CLICK_DRAG_TOLERANCE;
    mouseDownPosition = null;
    mouseDragging = false;

    if (shouldPlace && event.target === renderer.domElement) placeAtMouse(event);
  }, true);

  renderer.domElement.addEventListener('mouseleave', function () {
    if (!mouseDownPosition) {
      mousePreview = null;
      placingFromMouse = false;
    }
  });

  window.placePointAt = function (x, y, z) {
    return sceneState.placePoint(new THREE.Vector3(x, y, z));
  };

  window.log_stat = function () {
    return {
      pointCount: sceneState.placementVertices.length,
      triangleCount: sceneState.getTriangleCount(),
      snappedCount: sceneState.getSnappedCount(),
      vertices: sceneState.placementVertices.map(function (vertex) {
        return vertex.toArray();
      })
    };
  };

  window.resetScene = function () {
    if (sceneState) sceneState.reset();
  };



function animate() {


/*

cube.rotation.x =  camera.rotation.x;
cube.rotation.y =  camera.rotation.y;
cube.rotation.z =  camera.rotation.z;

*/

if (animationReady && placingFromMouse && mousePreview) {
    previewFinger.copy(mousePreview);
  } else {
    previewFinger.copy(activeFinger);
  }

  if (previewFinger.x || previewFinger.y || previewFinger.z) {
    var previewPoint = previewFinger.clone();

    if (countPoints % 3 === 0) {
      activeLine.geometry.vertices[1].copy(previewPoint);
    } else if (countPoints % 3 === 1) {
      activeTriangle.geometry.vertices[2].copy(previewPoint);
      activeLine.geometry.vertices[1].copy(previewPoint);
    } else {
      activeTriangle.geometry.vertices[2].copy(previewPoint);
    }

    activeTriangle.geometry.verticesNeedUpdate = true;
    activeTriangle.geometry.computeFaceNormals();
    activeLine.geometry.verticesNeedUpdate = true;
  }


  requestAnimationFrame(animate);
  controls.update();
  //  changeControlsIndex;
  render();

}




function render() {


  /*
          renderer.setViewport( 0, 0, window.innerWidth/2, window.innerHeight);
          renderer.setScissor( 0, 0, window.innerWidth/2, window.innerHeight);
          renderer.enableScissorTest ( true );
          renderer.setClearColor( view.background );

*/

//  renderer.autoClear = true;


  var sizeCamera = 200;

  renderer.clear();

  camera.updateProjectionMatrix();

  renderer.setViewport(0, 0, window.innerWidth , window.innerHeight);
  renderer.setScissor(0, 0, window.innerWidth , window.innerHeight);
  renderer.enableScissorTest(true);
  renderer.setClearColor(maincolor);

  renderer.render(scene, camera);



  cameraRight.updateProjectionMatrix();

  renderer.setViewport(window.innerWidth-sizeCamera,window.innerHeight-sizeCamera, sizeCamera, sizeCamera);
  renderer.setScissor(window.innerWidth -sizeCamera, window.innerHeight-sizeCamera, window.innerHeight,sizeCamera);
  renderer.enableScissorTest(true);
  //renderer.setClearColor(0xdd8888);

  renderer.render(scene, cameraRight);



  cameraTop.updateProjectionMatrix();

  renderer.setViewport(window.innerWidth-sizeCamera,window.innerHeight-sizeCamera*2, sizeCamera, sizeCamera);
  renderer.setScissor(window.innerWidth -sizeCamera, window.innerHeight-sizeCamera*2, window.innerHeight,sizeCamera);
  renderer.enableScissorTest(true);
//  renderer.setClearColor(0xdd8888);

  renderer.render(scene, cameraTop);

 // stats.update();

}





function leapToScene(leapPosition) {
  var x = (leapPosition[0] / 300) * SCENE_SIZE;
  var y = (((leapPosition[1]) - 200) / 300) * SCENE_SIZE;
  var z = (leapPosition[2] / 300) * SCENE_SIZE;
  var toReturn = new THREE.Vector3(x, y, z);
  return toReturn;
}



function onWindowResize() {

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  cameraRight.aspect = window.innerWidth / window.innerHeight;
  cameraRight.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);

  controls.handleResize();

  render();

}


function changeControlsIndex() {
  if (lastControlsIndex == controlsIndex) {
    if (index != controlsIndex && controlsIndex > -2) {
      // new object or camera to control
      if (controlsIndex > -2) {
        if (index > -1) objects[index].material.color.setHex(0xefefef);
        index = controlsIndex;
        if (index > -1) objects[index].material.color.setHex(0xff0000);
      }
    }
  }
  lastControlsIndex = controlsIndex;
}


function addGrid(size, step, color, opacity) {
  //     var size = 1000, step = 100;

  var geometry = new THREE.Geometry();

  for (var i = -size; i <= size; i += step) {

    geometry.vertices.push(new THREE.Vector3(-size, 0, i));
    geometry.vertices.push(new THREE.Vector3(size, 0, i));

    geometry.vertices.push(new THREE.Vector3(i, 0, -size));
    geometry.vertices.push(new THREE.Vector3(i, 0, size));

  }

  var material = new THREE.LineBasicMaterial({
    color: color,
    opacity: opacity
  });

  var line = new THREE.Line(geometry, material);
  line.type = THREE.LinePieces;
  scene.add(line);

  plane = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshBasicMaterial());
  plane.rotation.x = -Math.PI / 2;
  plane.visible = false;
  scene.add(plane);


}



function addLights() {

  // nice hipster effect var ambientLight = new THREE.AmbientLight(0x000044);
  var ambientLight = new THREE.AmbientLight(0x222233);
  scene.add(ambientLight);


  hemiLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.7);
  hemiLight.color.setHSL(0.6, 1, 0.6);
  hemiLight.groundColor.setHSL(0.095, 1, 0.75);
  hemiLight.position.set(0, 500, 0);
  scene.add(hemiLight);

  //

  dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.color.setHSL(0.8, 1, 0.95);
  dirLight.position.set(-1, 1.75, 1);
  scene.add(dirLight);

}

