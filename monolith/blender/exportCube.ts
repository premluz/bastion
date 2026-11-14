import { blenderCubes } from '../src/export/blenderCubes';

// Printed, not written: the package has no Node types, and the caller decides where the file goes.
console.log(JSON.stringify(blenderCubes()));
