%%start
unit(u8) set_thrust = fn(requested) {
    u8 thrust = if (requested > 75) { 80 } else { requested + 5 };
    core.require(thrust <= 80, {
        .stdout = "";
        .stderr = "Thrust exceeds 80.\n";
        .code = 1;
        .files = [];
    });
};
set_thrust(91);
%%end
