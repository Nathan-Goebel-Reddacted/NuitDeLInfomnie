# Stage dev : dotnet run sur le SDK (utilisé par docker-compose.yml).
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS dev
WORKDIR /app
COPY *.csproj ./
RUN dotnet restore
COPY . .
CMD ["dotnet", "run", "--no-restore"]

# Stage build : publish Release.
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /app
COPY *.csproj ./
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /out --no-restore

# Stage prod : runtime .NET seul (app console) + binaire publié.
FROM mcr.microsoft.com/dotnet/runtime:8.0 AS prod
WORKDIR /app
COPY --from=build /out ./
CMD ["dotnet", "csharp.dll"]
