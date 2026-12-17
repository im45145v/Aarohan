import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isSafeGatewayRequest } from "../src/lib/gateway-request";

describe("isSafeGatewayRequest", () => {
  const ok = { action: "https://bank.example/pay", method: "POST", fields: { a: "1" } };

  it("accepts an https POST form", () => assert.ok(isSafeGatewayRequest(ok)));
  it("accepts a GET request", () => assert.ok(isSafeGatewayRequest({ ...ok, method: "GET" })));
  it("accepts http only on localhost", () => {
    assert.ok(isSafeGatewayRequest({ ...ok, action: "http://localhost:3000/mock" }));
    assert.ok(!isSafeGatewayRequest({ ...ok, action: "http://bank.example/pay" }));
  });
  it("rejects javascript: and data: URLs", () => {
    assert.ok(!isSafeGatewayRequest({ ...ok, action: "javascript:alert(1)" }));
    assert.ok(!isSafeGatewayRequest({ ...ok, action: "data:text/html,x" }));
  });
  it("rejects bad methods, field types and non-objects", () => {
    assert.ok(!isSafeGatewayRequest({ ...ok, method: "PUT" }));
    assert.ok(!isSafeGatewayRequest({ ...ok, fields: { a: 1 } }));
    assert.ok(!isSafeGatewayRequest(null));
    assert.ok(!isSafeGatewayRequest("https://bank.example"));
  });
});
