// items.js - Reexporta desde game-data para compatibilidad
// Todos los datos de items están centralizados en game-data.js

import { itemsDB as db, getItemById as getById, getItemDescription as getDesc, vendorInventories as vendors } from './game-data.js';

// Reexportar todo para compatibilidad con código existente
export const itemsDB = db;
export const getItemById = getById;
export const getItemDescription = getDesc;
export const vendorInventories = vendors;

// Función helper para obtener items por tipo
export function getItemsByType(type) {
    return Object.values(db).filter(item => item.type === type);
}

// Función helper para obtener items por slot de equipo
export function getItemsBySlot(slot) {
    return Object.values(db).filter(item => item.type === 'armor' && item.slot === slot);
}

// Función helper para obtener todos los items (array)
export function getAllItems() {
    return Object.values(db);
}