import type {SpindleAPI} from "lumiverse-spindle-types";
import {emptyPortraitSources,rasterData,type PortraitSources} from "./portraits";
/** UI-only bytes: never saved to shared chat state or passed to prompt assembly. */
export async function loadPortraitSources(api:SpindleAPI,chatId:string,userId:string,player:string|undefined,onFailure?:(operation:"portraits.character"|"portraits.persona",error:unknown)=>void):Promise<PortraitSources>{
 const result=emptyPortraitSources();if(!userId||!chatId)return result;
 const chat=await api.chats.get(chatId,userId);if(!chat||chat.id!==chatId)return result;
 if(!api.permissions.has("images"))return result;
 if(api.permissions.has("characters")&&chat.character_id)try{
  const c=await api.characters.get(chat.character_id,userId);
  if(c?.image_id)result.characters.push({name:c.name,data:rasterData(await api.images.readBinary(c.image_id,userId))});
 }catch(error){onFailure?.("portraits.character",error);/* Optional avatars never block the phone. */}
 if(api.permissions.has("personas")&&player)try{
  const p=await api.personas.getActive(userId);
  if(p?.image_id&&p.name.trim().toLocaleLowerCase("en-US")===player.trim().toLocaleLowerCase("en-US"))result.persona={name:p.name,data:rasterData(await api.images.readBinary(p.image_id,userId))};
 }catch(error){onFailure?.("portraits.persona",error);/* Do not search other personas or substitute another user's avatar. */}
 return result;
}

export interface PortraitOption {
 id: string;
 label: string;
 kind: "character" | "gallery" | "persona";
}

export async function listLumiversePortraitOptions(
 api: SpindleAPI,
 chatId: string,
 userId: string
): Promise<PortraitOption[]> {
 const options: PortraitOption[] = [];
 if (!userId || !chatId || !api.permissions.has("images")) return options;
 const chat = await api.chats.get(chatId, userId);
 if (!chat || chat.id !== chatId) return options;
 const seen = new Set<string>();
 const push = (id: string | null | undefined, label: string, kind: PortraitOption["kind"]) => {
  if (!id || seen.has(id)) return;
  seen.add(id);
  options.push({ id, label: label.slice(0, 120), kind });
 };
 if (api.permissions.has("characters") && chat.character_id) {
  try {
   const c = await api.characters.get(chat.character_id, userId);
   if (c) {
    const fullName = c.name.trim() || "Character";
    if (c.image_id) push(c.image_id, `${fullName}-avatar`, "character");
    if (typeof api.characters.getGallery === "function") {
     const gallery = await api.characters.getGallery(chat.character_id, userId);
     for (let i = 0; i < gallery.length; i++) {
      const item = gallery[i];
      const rawName = (item.caption || "").trim() || (item.reference || "").replace(/^gallery:\/\//i, "").trim() || `gallery ${i + 1}`;
      push(item.image_id, `${fullName}-${rawName}`, "gallery");
     }
    }
   }
  } catch { /* Optional character gallery never blocks the picker. */ }
 }
 if (api.permissions.has("personas")) {
  try {
   const active = await api.personas.getActive(userId);
   if (active?.image_id) {
    const pName = active.name.trim() || "Persona";
    push(active.image_id, `${pName}-current persona`, "persona");
   }
  } catch { /* Optional active persona. */ }
  try {
   const listed = await api.personas.list({ limit: 100, userId });
   for (const p of listed?.data ?? []) {
    if (!p?.image_id) continue;
    const pName = p.name.trim() || "Persona";
    push(p.image_id, `${pName}-persona`, "persona");
   }
  } catch { /* Optional persona list. */ }
 }
 return options;
}

export async function readLumiversePortraitImage(
 api: SpindleAPI,
 chatId: string,
 userId: string,
 imageId: string
): Promise<string> {
 if (!imageId || imageId.length > 256) throw new Error("Invalid image selection.");
 const allowed = await listLumiversePortraitOptions(api, chatId, userId);
 if (!allowed.some(o => o.id === imageId)) throw new Error("Selected image is not available for this chat.");
 return rasterData(await api.images.readBinary(imageId, userId));
}
