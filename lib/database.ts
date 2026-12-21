import { createStore } from "idb-keyval";
let store: ReturnType<typeof createStore>;
export const database = () => (store ??= createStore("hello-2027", "projects"));
