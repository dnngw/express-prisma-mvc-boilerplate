export class RefreshTokenModel {
  static isExpired(tokenRecord, referenceDate = new Date()) {
    return tokenRecord.expiresAt <= referenceDate;
  }

  static isRevoked(tokenRecord) {
    return tokenRecord.revokedAt !== null;
  }

  static isValid(tokenRecord, referenceDate = new Date()) {
    return (
      Boolean(tokenRecord) &&
      !RefreshTokenModel.isRevoked(tokenRecord) &&
      !RefreshTokenModel.isExpired(tokenRecord, referenceDate)
    );
  }
}
