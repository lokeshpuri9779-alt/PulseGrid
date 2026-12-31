import test from "node:test";
import assert from "node:assert/strict";
import {isValidTimeZone,formatZoneTime,formatZoneOffset,localInputToInstant} from "../assets/world-clock-core.mjs";

test("accepts IANA zones and rejects invalid identifiers",()=>{assert.equal(isValidTimeZone("Asia/Kolkata"),true);assert.equal(isValidTimeZone("Europe/London"),true);assert.equal(isValidTimeZone("Not/A_Zone"),false);});
test("formats the same instant in different zones",()=>{const instant=new Date("2026-01-15T12:00:00Z");assert.match(formatZoneTime(instant,"Asia/Kolkata","en-GB"),/17:30:00/);assert.match(formatZoneTime(instant,"America/New_York","en-GB"),/07:00:00/);});
test("uses date-specific daylight saving offsets",()=>{assert.equal(formatZoneOffset(new Date("2026-01-15T12:00:00Z"),"America/New_York"),"UTC-05:00");assert.equal(formatZoneOffset(new Date("2026-07-15T12:00:00Z"),"America/New_York"),"UTC-04:00");});
test("parses valid device-local date-time values",()=>{const parsed=localInputToInstant("2026-12-29T19:30");assert.ok(parsed instanceof Date);assert.equal(parsed.getFullYear(),2026);assert.equal(parsed.getMinutes(),30);});
test("rejects malformed and impossible local date-time values",()=>{assert.equal(localInputToInstant("2026-02-30T10:00"),null);assert.equal(localInputToInstant("not-a-date"),null);assert.equal(localInputToInstant("2026-01-01"),null);});
test("rejects invalid instant or zone in formatting helpers",()=>{assert.throws(()=>formatZoneTime("invalid","UTC"),RangeError);assert.throws(()=>formatZoneOffset(Date.now(),"bad-zone"),RangeError);});

test("parses local date-times in years 0001 through 0099 without JavaScript year remapping",()=>{const parsed=localInputToInstant("0001-01-01T12:30");assert.ok(parsed instanceof Date);assert.equal(parsed.getFullYear(),1);assert.equal(parsed.getMonth(),0);assert.equal(parsed.getDate(),1);assert.equal(parsed.getHours(),12);assert.equal(parsed.getMinutes(),30);});
test("parses local date-times across the year 0099 to 0100 boundary",()=>{const parsed=localInputToInstant("0099-12-31T23:45");assert.ok(parsed instanceof Date);assert.equal(parsed.getFullYear(),99);assert.equal(parsed.getMonth(),11);assert.equal(parsed.getDate(),31);assert.equal(parsed.getHours(),23);assert.equal(parsed.getMinutes(),45);});
