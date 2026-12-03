// In-memory replacement for "firebase-admin/firestore", used only by the browser demo.
// It implements the subset of the Admin SDK that the API handlers use, so the real
// handlers run unchanged on fake data that lives in the visitor's browser.

class Timestamp {
    constructor(millis) {
        this._millis = Number(millis);
    }

    static now() {
        return new Timestamp(Date.now());
    }

    static fromMillis(millis) {
        return new Timestamp(millis);
    }

    static fromDate(date) {
        return new Timestamp(date.getTime());
    }

    toMillis() {
        return this._millis;
    }

    toDate() {
        return new Date(this._millis);
    }

    valueOf() {
        return this._millis;
    }
}

class Sentinel {
    constructor(kind, value) {
        this.kind = kind;
        this.value = value;
    }
}

const FieldValue = {
    delete: () => new Sentinel("delete"),
    increment: n => new Sentinel("increment", Number(n)),
    serverTimestamp: () => new Sentinel("serverTimestamp"),
    arrayUnion: (...items) => new Sentinel("arrayUnion", items),
    arrayRemove: (...items) => new Sentinel("arrayRemove", items)
};

function clone(value) {
    if (value instanceof Timestamp) return new Timestamp(value._millis);
    if (value instanceof Date) return new Timestamp(value.getTime());
    if (Array.isArray(value)) return value.map(clone);
    if (value && typeof value === "object" && !(value instanceof Sentinel)) {
        const out = {};
        for (const [key, item] of Object.entries(value)) {
            if (item !== undefined) out[key] = clone(item);
        }
        return out;
    }
    return value;
}

function sameValue(first, second) {
    return JSON.stringify(encode(first)) === JSON.stringify(encode(second));
}

function applySentinel(current, sentinel) {
    switch (sentinel.kind) {
        case "increment": return (typeof current === "number" ? current : 0) + sentinel.value;
        case "serverTimestamp": return Timestamp.now();
        case "arrayUnion": {
            const list = Array.isArray(current) ? [...current] : [];
            for (const item of sentinel.value) if (!list.some(existing => sameValue(existing, item))) list.push(clone(item));
            return list;
        }
        case "arrayRemove": {
            const list = Array.isArray(current) ? current : [];
            return list.filter(existing => !sentinel.value.some(item => sameValue(existing, item)));
        }
        default: return current;
    }
}

function resolveSentinels(target, source) {
    for (const [key, value] of Object.entries(source)) {
        if (value === undefined) continue;
        if (value instanceof Sentinel) {
            if (value.kind === "delete") delete target[key];
            else target[key] = applySentinel(target[key], value);
        } else if (value && typeof value === "object" && !Array.isArray(value)
                && !(value instanceof Timestamp) && !(value instanceof Date)) {
            const nested = target[key] && typeof target[key] === "object" && !Array.isArray(target[key])
                && !(target[key] instanceof Timestamp) ? target[key] : {};
            target[key] = resolveSentinels(nested, value);
        } else {
            target[key] = clone(value);
        }
    }
    return target;
}

function setPath(target, path, value) {
    const parts = path.split(".");
    let node = target;
    for (const part of parts.slice(0, -1)) {
        if (!node[part] || typeof node[part] !== "object") node[part] = {};
        node = node[part];
    }
    const last = parts[parts.length - 1];
    if (value instanceof Sentinel) {
        if (value.kind === "delete") delete node[last];
        else node[last] = applySentinel(node[last], value);
    } else {
        node[last] = clone(value);
    }
}

function getPath(data, path) {
    return path.split(".").reduce((node, part) => (node == null ? undefined : node[part]), data);
}

function comparable(value) {
    if (value instanceof Timestamp) return value._millis;
    if (value instanceof Date) return value.getTime();
    return value;
}

function compare(first, second) {
    const a = comparable(first);
    const b = comparable(second);
    if (a === b) return 0;
    if (a === undefined || a === null) return -1;
    if (b === undefined || b === null) return 1;
    return a < b ? -1 : 1;
}

function matches(data, filter) {
    const value = getPath(data, filter.field);
    const target = filter.value;
    switch (filter.op) {
        case "==": return value !== undefined && compare(value, target) === 0;
        case "!=": return value !== undefined && compare(value, target) !== 0;
        case "<": return value !== undefined && compare(value, target) < 0;
        case "<=": return value !== undefined && compare(value, target) <= 0;
        case ">": return value !== undefined && compare(value, target) > 0;
        case ">=": return value !== undefined && compare(value, target) >= 0;
        case "in": return target.some(item => compare(value, item) === 0);
        case "not-in": return value !== undefined && !target.some(item => compare(value, item) === 0);
        case "array-contains": return Array.isArray(value) && value.some(item => compare(item, target) === 0);
        default: throw new Error(`Unsupported operator ${filter.op}`);
    }
}

function encode(value) {
    if (value instanceof Timestamp) return { __ts: value._millis };
    if (Array.isArray(value)) return value.map(encode);
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encode(item)]));
    }
    return value;
}

function decode(value) {
    if (Array.isArray(value)) return value.map(decode);
    if (value && typeof value === "object") {
        if (Object.keys(value).length === 1 && typeof value.__ts === "number") return new Timestamp(value.__ts);
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decode(item)]));
    }
    return value;
}

let autoIdCounter = 0;
function autoId() {
    autoIdCounter += 1;
    return `${Date.now().toString(36)}${autoIdCounter.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

class DocumentSnapshot {
    constructor(ref, data) {
        this.ref = ref;
        this.id = ref.id;
        this._data = data;
        this.exists = data !== undefined;
    }

    data() {
        return this._data === undefined ? undefined : clone(this._data);
    }

    get(field) {
        return this._data === undefined ? undefined : clone(getPath(this._data, field));
    }
}

class QuerySnapshot {
    constructor(docs) {
        this.docs = docs;
        this.size = docs.length;
        this.empty = docs.length === 0;
    }

    forEach(callback) {
        this.docs.forEach(callback);
    }
}

class Query {
    constructor(db, path, filters = [], orders = [], limitCount = null, startAfterValues = null) {
        this._db = db;
        this._path = path;
        this._filters = filters;
        this._orders = orders;
        this._limit = limitCount;
        this._startAfter = startAfterValues;
    }

    where(field, op, value) {
        return new Query(this._db, this._path, [...this._filters, { field, op, value }], this._orders, this._limit, this._startAfter);
    }

    orderBy(field, direction = "asc") {
        return new Query(this._db, this._path, this._filters, [...this._orders, { field, direction }], this._limit, this._startAfter);
    }

    limit(count) {
        return new Query(this._db, this._path, this._filters, this._orders, count, this._startAfter);
    }

    startAfter(snapshot) {
        return new Query(this._db, this._path, this._filters, this._orders, this._limit, snapshot);
    }

    _run() {
        let docs = this._db._listCollection(this._path)
            .filter(([, data]) => this._filters.every(filter => matches(data, filter)));
        if (this._orders.length) {
            docs.sort(([idA, a], [idB, b]) => {
                for (const order of this._orders) {
                    const result = order.field === "__name__" ? compare(idA, idB) : compare(getPath(a, order.field), getPath(b, order.field));
                    if (result) return order.direction === "desc" ? -result : result;
                }
                return compare(idA, idB);
            });
        } else {
            docs.sort(([idA], [idB]) => compare(idA, idB));
        }
        if (this._startAfter && this._startAfter.id) {
            const index = docs.findIndex(([id]) => id === this._startAfter.id);
            if (index >= 0) docs = docs.slice(index + 1);
        }
        if (this._limit !== null) docs = docs.slice(0, this._limit);
        return docs.map(([id, data]) => new DocumentSnapshot(new DocumentReference(this._db, `${this._path}/${id}`), data));
    }

    async get() {
        return new QuerySnapshot(this._run());
    }

    count() {
        return { get: async () => ({ data: () => ({ count: this._run().length }) }) };
    }

    onSnapshot(next) {
        const fire = () => next(new QuerySnapshot(this._run()));
        return this._db._listen(fire);
    }
}

class CollectionReference extends Query {
    constructor(db, path) {
        super(db, path);
        this.id = path.split("/").pop();
        this.path = path;
    }

    doc(id) {
        return new DocumentReference(this._db, `${this.path}/${id === undefined ? autoId() : id}`);
    }

    async add(data) {
        const ref = this.doc();
        await ref.set(data);
        return ref;
    }
}

class DocumentReference {
    constructor(db, path) {
        this._db = db;
        this.path = path;
        this.id = path.split("/").pop();
        this.parent = { id: path.split("/").slice(-2, -1)[0], path: path.split("/").slice(0, -1).join("/") };
    }

    collection(name) {
        return new CollectionReference(this._db, `${this.path}/${name}`);
    }

    async get() {
        return new DocumentSnapshot(this, this._db._read(this.path));
    }

    async set(data, options) {
        this._db._write([{ type: "set", ref: this, data, options }]);
    }

    async update(data) {
        this._db._write([{ type: "update", ref: this, data }]);
    }

    async create(data) {
        this._db._write([{ type: "create", ref: this, data }]);
    }

    async delete() {
        this._db._write([{ type: "delete", ref: this }]);
    }

    onSnapshot(next) {
        const fire = () => next(new DocumentSnapshot(this, this._db._read(this.path)));
        return this._db._listen(fire);
    }
}

function writeCollector() {
    const writes = [];
    const collector = {
        writes,
        set(ref, data, options) {
            writes.push({ type: "set", ref, data, options });
            return collector;
        },
        update(ref, data) {
            writes.push({ type: "update", ref, data });
            return collector;
        },
        create(ref, data) {
            writes.push({ type: "create", ref, data });
            return collector;
        },
        delete(ref) {
            writes.push({ type: "delete", ref });
            return collector;
        }
    };
    return collector;
}

function firestoreError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

class MemoryFirestore {
    constructor() {
        this._docs = new Map();
        this._listeners = new Set();
        this._onChange = null;
    }

    collection(path) {
        return new CollectionReference(this, path);
    }

    doc(path) {
        return new DocumentReference(this, path);
    }

    batch() {
        const collector = writeCollector();
        collector.commit = async () => {
            this._write(collector.writes);
        };
        return collector;
    }

    async runTransaction(callback) {
        const collector = writeCollector();
        const transaction = {
            ...collector,
            get: async target => (target instanceof DocumentReference ? target.get() : target.get()),
            getAll: async (...refs) => Promise.all(refs.map(ref => ref.get()))
        };
        for (const method of ["set", "update", "create", "delete"]) {
            transaction[method] = (...args) => {
                collector[method](...args);
                return transaction;
            };
        }
        const result = await callback(transaction);
        this._write(collector.writes);
        return result;
    }

    _read(path) {
        return this._docs.get(path);
    }

    _listCollection(path) {
        const depth = path.split("/").length + 1;
        const prefix = `${path}/`;
        return [...this._docs.entries()]
            .filter(([key]) => key.startsWith(prefix) && key.split("/").length === depth)
            .map(([key, data]) => [key.slice(prefix.length), data]);
    }

    _write(writes) {
        for (const write of writes) {
            const path = write.ref.path;
            if (write.type === "create" && this._docs.has(path)) {
                throw firestoreError(6, "6 ALREADY_EXISTS: Document already exists");
            }
            if (write.type === "update" && !this._docs.has(path)) {
                throw firestoreError(5, "5 NOT_FOUND: No document to update");
            }
        }
        for (const write of writes) {
            const path = write.ref.path;
            if (write.type === "delete") {
                this._docs.delete(path);
            } else if (write.type === "update") {
                const next = clone(this._docs.get(path));
                for (const [field, value] of Object.entries(write.data)) {
                    if (value !== undefined) setPath(next, field, value);
                }
                this._docs.set(path, next);
            } else {
                const merge = write.options && (write.options.merge || write.options.mergeFields);
                const base = merge ? clone(this._docs.get(path) || {}) : {};
                this._docs.set(path, resolveSentinels(base, write.data));
            }
        }
        if (writes.length) {
            this._listeners.forEach(listener => listener());
            if (this._onChange) this._onChange();
        }
    }

    _listen(fire) {
        this._listeners.add(fire);
        setTimeout(fire, 0);
        return () => this._listeners.delete(fire);
    }

    exportData() {
        return Object.fromEntries([...this._docs.entries()].map(([key, data]) => [key, encode(data)]));
    }

    importData(data) {
        this._docs = new Map(Object.entries(data || {}).map(([key, value]) => [key, decode(value)]));
    }
}

const sharedDb = new MemoryFirestore();

function getFirestore() {
    return sharedDb;
}

module.exports = { FieldValue, Timestamp, getFirestore, MemoryFirestore };
