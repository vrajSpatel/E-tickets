import { MongoBinary } from 'mongodb-memory-server-core';

// The first run downloads MongoDB. Doing it here keeps the download out of the test timeouts.
export default () => MongoBinary.getPath();
