# giro

API de controle de estoque e vendas para várias lojas, feita com ASP.NET Core e PostgreSQL.

## Requisitos

- .NET SDK 10 (ou 9)
- PostgreSQL 14 ou mais novo

## Como rodar

### 1. Configurar

Crie um arquivo `.env` na mesma pasta do `Program.cs`:

```
ConnectionStrings__Default=Host=localhost;Port=5432;Database=giro;Username=postgres;Password=sua-senha

Jwt__Key=troque-por-um-segredo-longo-com-32-ou-mais-caracteres
Jwt__Issuer=giro
Jwt__Audience=giro
Jwt__ExpiresMinutes=60
```

### 2. Criar o banco de dados

```bash
dotnet tool install --global dotnet-ef   
dotnet ef migrations add Initial
dotnet ef database update
```

### 3. Executar

```bash
dotnet run
```

## Testar a API

Com o programa rodando, abra o Swagger no navegador:

```
https://localhost:<porta>/swagger
```

A porta aparece no terminal e em `Properties/launchSettings.json`.
