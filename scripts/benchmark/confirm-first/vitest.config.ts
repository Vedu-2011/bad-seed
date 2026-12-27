import base from "../../../vitest.config";
export default { ...base, test: { include: ["scripts/benchmark/confirm-first/render.check.ts"], silent: true } };
