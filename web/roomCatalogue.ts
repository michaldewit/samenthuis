import catalogue from "../data/ruimtes.json";

export const rooms = catalogue.rooms.map(room => room.label);
export const roomTemplates: Readonly<Record<string, readonly string[]>> =
  Object.fromEntries(catalogue.rooms.map(room => [room.label, room.templates]));
