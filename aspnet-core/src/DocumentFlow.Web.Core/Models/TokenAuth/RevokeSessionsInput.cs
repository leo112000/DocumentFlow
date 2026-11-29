namespace DocumentFlow.Models.TokenAuth
{
    /// <summary>
    /// Đầu vào khi thu hồi phiên đăng nhập của người dùng.
    /// </summary>
    public class RevokeSessionsInput
    {
        /// <summary>
        /// Mã người dùng cần thu hồi phiên. Để trống nếu tự thu hồi phiên của chính mình.
        /// </summary>
        public long? UserId { get; set; }
    }
}
