// Storage interface is not used in this project
// We use MongoDB directly through Mongoose models
// See db/models.ts for data persistence

export interface IStorage {}

export class MemStorage implements IStorage {}

export const storage = new MemStorage();
