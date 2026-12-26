/**
 * How the light of the studio falls on everything in the ride, and what the steel mirrors of it.
 * This is GLSL, the language of the graphics card, which runs it for every pixel.
 *
 * Three.js itself takes that light from a picture that is infinitely far away. A flat sheet of
 * steel then mirrors a single spot of it, and turns into one even grey. Here the jeepney stands in
 * a round room instead, with nine metres to the wall, and what it mirrors is worked out for every
 * point of the steel: shapes that slide over the sheets, lights under the ceiling, and the ground
 * in the colour of the section.
 *
 * How to read it: a `vec3` is three numbers in one, x y z or red green blue, and a sum is done with
 * all three at once. `mix` is `lerp`. Many factors answer a question with a number from 0 (no) to 1
 * (yes): `down( 2.0, 2.13, here.y )` asks "is this point below the roof?", with a soft edge from 2
 * to 2.13 metres. Where such factors are multiplied, all of them have to be true.
 *
 * It takes the place of the piece `envmap_physical_pars_fragment` of Three.js 0.160, which has to
 * offer the two functions at the end. The shader of the passengers uses `worldPos`, `onCar`,
 * `turnToCar` and `down` as well.
 */
export const STUDIO_LIGHT = /* glsl */ `
// What every material knows about the scene: see uniforms.ts
uniform vec3 uField;
uniform float uEnv;
uniform float uTubes;
uniform float uRoad;
uniform float uRoof;
uniform float uNight;
uniform float uSweep;
uniform float uLight;
uniform vec4 uCar;

// The rest is only for materials that were given the reflections.
#ifdef ENVMAP_TYPE_CUBE_UV

// ---- Where things are ----

// The point that is being coloured, in metres.
vec3 worldPos() {
  return ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz + cameraPosition;
}

// A direction on the ground, turned so that x runs along the jeepney and y across it.
vec2 turnToCar( vec2 direction ) {
  return vec2( dot( direction, uCar.zw ), dot( direction, vec2( - uCar.w, uCar.z ) ) );
}

// A place on the ground, in metres along the jeepney and across it, from its middle.
vec2 onCar( vec2 place ) {
  return turnToCar( place - uCar.xy );
}

// ---- Soft edges ----

// Goes from 1 down to 0 while x goes from a to b: the opposite of smoothstep.
float down( float a, float b, float x ) {
  return 1.0 - smoothstep( a, b, x );
}

// 1 on a strip that reaches halfWidth to both sides of x = 0, and 0 beside it. A strip that is
// blurred further than its own width gets fainter.
float strip( float x, float halfWidth, float blur ) {
  return down( halfWidth - blur, halfWidth + blur, abs( x ) ) * min( 1.0, halfWidth / blur );
}

// ---- What the steel mirrors ----
//
// here: the point of the steel, and self: the same point on the jeepney, as onCar gives it.
// ray: the direction in which the steel mirrors the studio from there.
// spread: how far the rays fan out, because no steel is perfectly smooth. So whatever is further
// away is more blurred.

// The ground has the colour of the section, and washes out to sky with distance. On it lies the
// painted road, or a white board such as photographers put beside a car.
vec3 mirroredGround( vec3 here, vec3 ray, float spread ) {
  // The spot where the ray meets the ground, at most thirty metres away.
  float far = min( here.y / max( - ray.y, 0.02 ), 30.0 );
  float blur = 0.025 + spread * far * 1.5;
  vec2 spot = onCar( here.xz + ray.xz * far );
  float fromBody = length( max( abs( spot ) - vec2( 2.75, 0.84 ), 0.0 ) );
  float fromMiddle = abs( spot.y );

  vec3 sky = vec3( 0.4, 0.43, 0.48 );
  vec3 board = vec3( 0.66, 0.69, 0.74 );
  vec3 asphalt = vec3( 0.062, 0.063, 0.088 );
  vec3 roadLine = vec3( 0.9, 0.85, 0.7 );
  vec3 ground = mix( uField * 0.68, sky, 0.7 * smoothstep( 1.1, 3.4, fromBody ) );
  ground = mix( ground, board, ( 1.0 - uRoad ) * strip( fromBody - 0.95, 0.3, blur ) );
  ground = mix( ground, asphalt, uRoad * down( - blur, blur, fromMiddle - 1.9 ) );
  ground = mix( ground, roadLine, uRoad * strip( fromMiddle - 1.69, 0.07, blur ) );

  // The body keeps the light off the ground beside it, and off its own steel below the floor.
  vec2 self = onCar( here.xz );
  float besideBody = 1.0 - 0.75 * exp( - 6.0 * fromBody * fromBody );
  float belowFloor = 1.0 - 0.7 * down( 0.5, 0.56, here.y )
    * down( 0.79, 0.86, abs( self.y ) ) * down( 2.3, 2.6, abs( self.x ) );
  ground *= besideBody * belowFloor;

  // At night the back of the jeepney mirrors the light on the ground behind it: red from the rear
  // lights, and warm in the middle, where the cabin shines out of the door.
  if ( uNight > 0.0 ) {
    vec2 behind = spot + vec2( 3.7, 0.0 );
    ground *= 1.0 - 0.45 * uNight;
    float strength = uNight * down( -2.6, -2.35, self.x ) * step( spot.x, 0.0 );
    vec3 rearLights = vec3( 0.42, 0.012, 0.01 )
      * exp( - 0.8 * behind.x * behind.x - 3.0 * pow2( abs( behind.y ) - 0.75 ) );
    vec3 door = vec3( 0.4, 0.2, 0.06 )
      * exp( - 0.4 * behind.x * behind.x - 5.0 * behind.y * behind.y );
    ground += strength * ( rearLights + door );
  }

  // Steel inside the cabin mirrors the cabin. Below the seats, that is only as wide as the aisle.
  float halfWidth = here.y > 0.98 ? 0.9 : 0.505;
  vec3 cabin = vec3( 0.1, 0.1, 0.12 ) + uNight * vec3( 0.42, 0.25, 0.1 );
  float inside = step( abs( self.y ), halfWidth ) * step( abs( self.x + 1.0 ), 1.72 )
    * step( 0.6, here.y );
  return mix( ground, cabin, inside );
}

// Three long lights under the ceiling, seven metres up: a wide box on the far side, a thin tube,
// and a wide box on the near side.
float mirroredCeiling( vec3 here, vec3 ray, float spread ) {
  float far = ( 7.0 - here.y ) / ray.y;
  float blur = 0.04 + spread * far * 1.5;
  float across = here.z + ray.z * far - uCar.y;
  float along = here.x + ray.x * far - uCar.x;
  float strength = uTubes * down( 6.0, 16.0, abs( along ) );
  float light = 0.62 * smoothstep( -11.0, -4.0, across ) * down( -3.3 - blur, -2.9 + blur, across );
  light += 1.3 * strip( across + 2.2, 0.14, blur );
  light += 0.8 * smoothstep( 0.15 - blur, 0.25 + blur, across ) * down( 1.5, 4.0, across );
  return strength * light;
}

// At night a giant yellow word stands on the page behind the jeepney. The sheets that the visitor
// looks along mirror it, as upright strokes with 1.15 metres from one to the next.
vec3 mirroredWord( vec3 here, vec3 ray ) {
  // As on a map: the way the visitor looks at this point, and the way that look goes on from there.
  vec2 look = normalize( here.xz - cameraPosition.xz );
  vec2 onward = normalize( ray.xz + 1e-4 );
  // How far it turns aside, and which part of the word it meets, seven metres further on.
  float aside = onward.x * look.y - onward.y * look.x;
  float across = dot( here.xz - uCar.xy, vec2( look.y, - look.x ) ) + aside * 7.0;
  return uNight * vec3( 1.0, 0.53, 0.014 )
    * step( 0.0, dot( onward, look ) ) * down( 0.5, 0.85, abs( aside ) )
    * smoothstep( 0.01, 0.06, ray.y ) * down( 0.25, 0.55, ray.y ) * smoothstep( 0.3, 1.7, here.y )
    * down( 0.38, 0.44, abs( fract( across / 1.15 + 0.15 ) - 0.5 ) );
}

// All of it together.
vec3 mirroredStudio( vec3 ray, float roughness ) {
  float spread = roughness * roughness;
  vec3 here = worldPos();

  // Where the ray meets the wall: a ball of nine metres round the middle of the jeepney, one metre
  // above the ground. What stands further off, such as an arch, is taken to be 3.4 metres from it.
  vec3 start = here - vec3( uCar.x, 1.0, uCar.y );
  start *= min( 1.0, 3.4 / length( start ) );
  float k = dot( start, ray );
  vec3 wall = start + ray * ( sqrt( k * k + 9.0 * 9.0 - dot( start, start ) ) - k );
  // 1 if it met the ground on its way there, and 0 if it did not.
  float ground = down( - 0.1 - spread * 6.0, 0.1 + spread * 6.0, wall.y + 1.0 );

  // The wall is a picture: see reflections.ts
  vec3 seen = vec3( 0.0 );
  if ( ground < 1.0 ) seen = textureCubeUV( envMap, normalize( wall ), roughness ).rgb * uEnv;
  if ( ray.y > 0.03 ) seen += mirroredCeiling( here, ray, spread );

  // The bar of light on the steel is a tall lamp that is carried past the side of the jeepney.
  if ( uSweep > -90.0 ) {
    vec2 self = onCar( here.xz );
    vec2 way = turnToCar( ray.xz );
    if ( way.y > 0.05 ) {
      float far = ( 4.5 - self.y ) / way.y;
      float height = here.y + ray.y * far;
      seen += 3.4 * strip( self.x + way.x * far - uSweep, 0.3, 0.1 + spread * far )
        * smoothstep( -0.6, 0.1, height ) * down( 3.0, 6.0, height );
    }
  }

  if ( uNight > 0.0 && ground < 1.0 ) seen += mirroredWord( here, ray );
  if ( ground > 0.0 ) seen = mix( seen, mirroredGround( here, ray, spread ), ground );
  return seen;
}

// ---- What falls on cloth, paint and skin ----

// The roof keeps the light of the ceiling out of the cabin: 1 in the open, and less under the roof.
float roofShade() {
  vec3 here = worldPos();
  vec2 self = onCar( here.xz );
  return 1.0 - 0.6 * uRoof * down( 0.8, 0.95, abs( self.y ) )
    * smoothstep( -2.75, -2.3, self.x ) * down( 1.2, 1.5, self.x )
    * down( 2.0, 2.13, here.y ) * smoothstep( 0.5, 0.7, here.y );
}

// What one lamp gives to a surface. facing: the way the surface looks. toLamp: the way to the lamp,
// and squared: the square of that distance.
float lampLight( vec3 facing, vec3 toLamp, float squared ) {
  return ( 0.25 + 0.75 * max( dot( facing, toLamp ) / sqrt( squared ), 0.0 ) ) / ( squared + 0.5 );
}

// The two lamps in the cabin at night. As real lights of Three.js they would cost time on every
// surface in every scene, all day long.
vec3 cabinLamps( vec3 normal ) {
  if ( uNight <= 0.0 ) return vec3( 0.0 );
  vec3 here = worldPos();
  vec2 self = onCar( here.xz );
  float inside = smoothstep( -2.78, -2.6, self.x ) * down( 1.2, 1.5, self.x )
    * down( 0.9, 0.96, abs( self.y ) ) * smoothstep( 0.45, 0.6, here.y );

  vec2 turned = turnToCar( normal.xz );
  vec3 facing = vec3( turned.x, normal.y, turned.y );
  vec3 toRear = vec3( -1.9 - self.x, 1.98 - here.y, - self.y );
  vec3 toFront = vec3( -0.2 - self.x, toRear.yz );
  float rearSquared = dot( toRear, toRear );
  float frontSquared = dot( toFront, toFront );
  return uNight * inside * vec3( 1.0, 0.74, 0.46 ) * 4.6
    * ( lampLight( facing, toRear, rearSquared ) + lampLight( facing, toFront, frontSquared ) );
}

// ---- What Three.js asks for ----
//
// "IBL" is light that comes from a picture. normal: the way the surface looks.

// The light that falls on a surface from all around.
vec3 getIBLIrradiance( const in vec3 normal ) {
  vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
  // Bare metal shows nothing of this light, so there is no need to look it up.
  vec3 walls = vec3( 0.4 );
  if ( metalness < 0.9 ) walls = textureCubeUV( envMap, worldNormal, 1.0 ).rgb;
  vec3 light = PI * walls;
  // What looks down gets its light from the ground, and with it some of the colour.
  light *= mix( vec3( 1.0 ), uField + 0.08, 0.8 * down( -0.7, 0.3, worldNormal.y ) );
  return light * roofShade() * uEnv * envMapIntensity + cabinLamps( worldNormal );
}

// What a surface mirrors.
vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
  vec3 ray = reflect( - viewDir, normal );
  // The rougher it is, the more it mirrors what is straight in front of it.
  ray = normalize( mix( ray, normal, roughness * roughness ) );
  ray = inverseTransformDirection( ray, viewMatrix );

  vec3 seen;
  if ( roughness > 0.3 ) {
    // Cloth, rubber and paint need no detail.
    vec3 walls = textureCubeUV( envMap, ray, roughness ).rgb * uEnv;
    seen = mix( walls, uField * 0.45, smoothstep( -0.15, 0.4, - ray.y ) )
      + uTubes * 0.9 * roofShade() * smoothstep( 0.3, 0.95, ray.y );
  } else {
    seen = mirroredStudio( ray, roughness );
  }
  return seen * envMapIntensity;
}

#endif
`;
