namespace giro.Stores.Dto;

public record RoleDto(int Id, string Name, bool IsSystem, List<string> Permissions, int MemberCount);

public record PermissionDto(string Name, string Description);
