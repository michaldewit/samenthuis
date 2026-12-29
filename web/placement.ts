import type { House, HouseObject } from "./house";

export function canPlace(house: House, item: HouseObject, destination: string) {
  if (destination === (item.Slot || "opslag")) return false;
  if (destination === "opslag") return true;
  const floor = (id: string) => house.Slots.some(slot => slot.ID === id && slot.Floor)
    || house.Chapters?.some(chapter => chapter.Slots.some(slot => slot.ID === id && slot.Floor));
  if (item.FloorFurniture && !floor(destination)) return false;
  const displaced = house.Objects.find(object => object.Slot === destination);
  return !displaced?.FloorFurniture || !item.Slot || Boolean(floor(item.Slot));
}
