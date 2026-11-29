%%start
struct copy Cell { u8 tag; u64 value; }
struct Carrier { Cell[] storage; }
generic T;
*u64(*(Cell[]),u64) child = fn(view,index) {
    *u64 local = &(*view)[index].value;
    local
};
unit(u64,u64) run = fn(count,index) {
    Cell[count] backing;
    Carrier old = { .storage = backing; };
    Carrier live = old;
    *u64 selected = child<bool>(&live.storage,index);
    *selected;
    Carrier moved = live;
    *selected;
    moved.storage;
};
run(4,3);
%%end
