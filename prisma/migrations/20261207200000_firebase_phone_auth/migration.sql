-- Phone OTP moved to Firebase Phone Auth: codes are no longer stored by the app.
DROP TABLE IF EXISTS "phone_codes";
DROP TYPE IF EXISTS "PhoneCodePurpose";
