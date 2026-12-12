// Injected by isolated simulation and rendering tests only. Allows constructing
// invalid snapshots and replaying deterministic scenarios without a player API.
window.__game.save=()=>{
  try{
    const saved=serializeVillage();
    if(!saved||autoSaveSuspended)return false;
    localStorage.setItem(SAVE_KEY,saved.raw);lastSaveError='';return true;
  }catch{lastSaveError='WRITE_FAILED';return false;}
};
window.__game.load=()=>{
  try{
    const raw=localStorage.getItem(SAVE_KEY);
    if(raw===null)return false;
    const candidate=raw.length<=SAVE_MAX_CHARS&&prepareGameSave(JSON.parse(raw));
    if(!candidate)throw Error('invalid fixture');
    candidate.apply();autoSaveSuspended=false;lastSaveError='';return true;
  }catch{autoSaveSuspended=true;lastSaveError='LOAD_REJECTED';return false;}
};
