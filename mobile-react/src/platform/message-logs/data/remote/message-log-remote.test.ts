import { apiService } from "@/src/core/api";
import { messageLogRemote } from "./message-log-remote";

jest.mock("@/src/core/api", () => ({ apiService: { get: jest.fn() } }));

describe("message log transport", () => {
  const criteria = { page: 1, pageSize: 25, recipient: "fixture@example.test" };
  const signal = new AbortController().signal;

  beforeEach(() => jest.clearAllMocks());

  it("uses the session scope and validates the server page", async () => {
    jest
      .mocked(apiService.get)
      .mockResolvedValue({ ...criteria, page: 2, items: [], totalCount: 0 });
    await expect(messageLogRemote.list(criteria, signal)).rejects.toThrow(
      "Invalid message history page",
    );
    expect(apiService.get).toHaveBeenCalledWith("message-logs", {
      params: criteria,
      signal,
    });
  });

  it("passes the same filters to XLSX and rejects a non-file response", async () => {
    const bytes = new Uint8Array([80, 75, 3, 4]).buffer;
    jest
      .mocked(apiService.get)
      .mockResolvedValueOnce(bytes)
      .mockResolvedValueOnce(new ArrayBuffer(4));
    await expect(messageLogRemote.export(criteria, signal)).resolves.toBe(
      bytes,
    );
    expect(apiService.get).toHaveBeenCalledWith("message-logs/export", {
      params: criteria,
      responseType: "arraybuffer",
      signal,
    });
    await expect(messageLogRemote.export(criteria, signal)).rejects.toThrow(
      "Invalid XLSX signature",
    );
  });
});
