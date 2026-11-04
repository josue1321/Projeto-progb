namespace giro.Stores.Dto;

public record StoreDto(int Id, string Name, DateTime CreatedAt, int MemberCount);

public record MyStoreDto(int Id, string Name, string Role, List<string> Permissions);
