// Adapterio sąsaja: sendAction(action), onState(cb), joinRoom().
// Dabar viskas vyksta naršyklėje. TODO: SupabaseAdapter (realtime kanalas + lentelė 'rooms') pridėsime vėliau.
export class LocalAdapter{constructor(){this.cb=()=>{}}joinRoom(){}onState(cb){this.cb=cb}sendAction(a){this.cb(a)}}
