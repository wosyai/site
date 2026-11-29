export const games = {
  "orbital": {
    "name": "Orbital",
    "tag": "SPACEWALK SIMULATION",
    "description": "Drift, grab a rail, and find your way back to the station.",
    "ref": "b84483425ac11d1b53d8c193d80ef11fcfb1ed4d",
    "start": 2394,
    "end": 2403,
    "caption": "The engine consumes control inputs in fixed simulation steps.",
    "source": "unit(i32) advance_fixed=fn(mask){\n    if(pending_time>=0.016666666666666666){\n        i32 pulse=control.contact_pulse();\n        set_rotator(core.float_trunc<f32>(control.axis(2)),core.float_trunc<f32>(control.axis(3)));\n        tick(0.016666666666666666,mask|pulse,core.float_trunc<f32>(control.axis(4)),core.float_trunc<f32>(control.axis(5)));\n        control.consume_pointer();\n        pending_time=pending_time-0.016666666666666666;\n        advance_fixed(mask);\n    };\n};\n"
  },
  "flight": {
    "name": "Flying Low",
    "tag": "AVIATION",
    "description": "Bank, climb, and fly a low route through the city.",
    "ref": "626b72f6fc6c4e47f4967c984ddbda6e1b2d7eb2",
    "start": 1355,
    "end": 1381,
    "caption": "The flight step updates airspeed, banking, lift, and position.",
    "source": "unit(u64,i32) fly = fn(lane,controls) {\n\tf32 banks = bank_control(controls);\n\tf32 climbs = if (held(controls,64)) { float_i(((controls >> 12) & 15)-7)/7.0 } else { axis(controls,4,8) };\n\tf32 power = axis(controls,16,32);\n\tif (lane == 0) { cockpit_drive = power; };\n\tf32 roll_old = poses[lane].roll;\n\tf32 pitch_old = poses[lane].pitch;\n\tf32 speed_old = poses[lane].speed;\n\tf32 pitch = blend(pitch_old,climbs*0.34,0.12);\n\tf32 roll = blend(roll_old,banks*0.90,0.16);\n\tf32 target_speed = 24.0 + power*9.0 - pitch*19.0 - abs_f(roll)*3.0;\n\tf32 speed = clamp(blend(speed_old,target_speed,0.037),11.5,45.0);\n\tf32 turn = roll * (0.0275 + (24.0-speed)*0.00028);\n\tf32 heading = wrap(poses[lane].heading + turn);\n\tf32 glide = if (speed < 15.5) { (15.5-speed)*0.82 } else { 0.0 };\n\tf32 lift = pitch*speed-glide-abs_f(roll)*1.1;\n\tf32 climb = blend(poses[lane].climb,lift,0.16);\n\tf32 travel = speed / 30.0;\n\tposes[lane].x = poses[lane].x + travel*sin_small(heading);\n\tposes[lane].y = poses[lane].y + climb/30.0;\n\tposes[lane].z = poses[lane].z + travel*cos_small(heading);\n\tposes[lane].heading = heading;\n\tposes[lane].pitch = pitch;\n\tposes[lane].roll = roll;\n\tposes[lane].speed = speed;\n\tposes[lane].climb = climb;\n};\n"
  },
  "voxel": {
    "name": "Pocket Island",
    "tag": "VOXEL SANDBOX",
    "description": "Explore the island and build with the blocks you find.",
    "ref": "626b72f6fc6c4e47f4967c984ddbda6e1b2d7eb2",
    "start": 263,
    "end": 275,
    "caption": "The engine computes terrain bounds for the selected mode.",
    "source": "\ni32() terrain_columns = fn { 8 };\n\ni32() terrain_span = fn {\n\t12 * (if (beacon_phase == BeaconPhase::sandbox) { creative_columns() } else { terrain_columns() })\n};\n\nf32() terrain_span_f = fn { core.sint_to_float<f32>(terrain_span()) };\n\nbool(i32, i32, i32) inside = fn(x, y, z) {\n\ti32 span = terrain_span();\n\tx >= 0 && x < span && y >= 0 && y < 16 && z >= 0 && z < span\n};\n"
  },
  "ferry": {
    "name": "Last Ferry",
    "tag": "DRIVING",
    "description": "Find your way through the city before the ferry leaves.",
    "ref": "626b72f6fc6c4e47f4967c984ddbda6e1b2d7eb2",
    "start": 42,
    "end": 50,
    "caption": "The navigation routine converts a direction vector to an approximate bearing.",
    "source": "f32(f32, f32) bearing = fn(x, z) {\n    f32 ax=abs_f(x); f32 az=abs_f(z);\n    bool steep=ax>az;\n    f32 ratio=if (steep) { az/ax } else { ax/az };\n    f32 angle=ratio*(0.78539816+0.273*(1.0-ratio));\n    f32 quadrant=if (steep) { 1.57079633-angle } else { angle };\n    f32 magnitude=if (z<0.0) { 3.14159265-quadrant } else { quadrant };\n    if (x<0.0) { -magnitude } else { magnitude }\n};\n"
  }
};
