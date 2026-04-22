import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logger";

describe("logger", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let infoSpy: ReturnType<typeof vi.spyOn>;
  let debugSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});
    window.localStorage.clear();
    logger.refresh();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    logger.refresh();
  });

  it("respeita o nível 'warn' (suprime info/debug, mantém warn/error)", () => {
    logger.setLevel("warn");
    logger.error("e");
    logger.warn("w");
    logger.info("i");
    logger.debug("d");
    expect(errorSpy).toHaveBeenCalledOnce();
    expect(warnSpy).toHaveBeenCalledOnce();
    expect(infoSpy).not.toHaveBeenCalled();
    expect(debugSpy).not.toHaveBeenCalled();
  });

  it("nível 'silent' suprime tudo", () => {
    logger.setLevel("silent");
    logger.error("e");
    logger.warn("w");
    logger.info("i");
    logger.debug("d");
    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
    expect(infoSpy).not.toHaveBeenCalled();
    expect(debugSpy).not.toHaveBeenCalled();
  });

  it("nível 'debug' libera todos os canais", () => {
    logger.setLevel("debug");
    logger.info("i");
    logger.debug("d");
    expect(infoSpy).toHaveBeenCalledOnce();
    expect(debugSpy).toHaveBeenCalledOnce();
  });

  it("setLevel persiste em localStorage e sobrevive a refresh()", () => {
    logger.setLevel("error");
    expect(window.localStorage.getItem("hr:log-level")).toBe("error");
    logger.refresh();
    expect(logger.getLevel()).toBe("error");
  });

  it("setLevel(null) remove o override", () => {
    logger.setLevel("error");
    logger.setLevel(null);
    expect(window.localStorage.getItem("hr:log-level")).toBeNull();
  });

  it("ignora valores inválidos no localStorage e cai no default", () => {
    window.localStorage.setItem("hr:log-level", "loud");
    logger.refresh();
    // default em DEV é "debug"; em prod "warn" — qualquer um é válido aqui,
    // o importante é não crashar e não aceitar "loud".
    expect(["debug", "warn"]).toContain(logger.getLevel());
  });

  it("expõe handle global window.__logger", () => {
    expect((window as unknown as { __logger?: typeof logger }).__logger).toBe(logger);
  });
});
