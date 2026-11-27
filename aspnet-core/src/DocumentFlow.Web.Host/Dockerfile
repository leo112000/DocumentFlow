FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build

WORKDIR /src
COPY ["src/DocumentFlow.Web.Host/DocumentFlow.Web.Host.csproj", "src/DocumentFlow.Web.Host/"]
COPY ["src/DocumentFlow.Web.Core/DocumentFlow.Web.Core.csproj", "src/DocumentFlow.Web.Core/"]
COPY ["src/DocumentFlow.Application/DocumentFlow.Application.csproj", "src/DocumentFlow.Application/"]
COPY ["src/DocumentFlow.Core/DocumentFlow.Core.csproj", "src/DocumentFlow.Core/"]
COPY ["src/DocumentFlow.EntityFrameworkCore/DocumentFlow.EntityFrameworkCore.csproj", "src/DocumentFlow.EntityFrameworkCore/"]
WORKDIR "/src/src/DocumentFlow.Web.Host"
RUN dotnet restore 

WORKDIR /src
COPY ["src/DocumentFlow.Web.Host", "src/DocumentFlow.Web.Host"]
COPY ["src/DocumentFlow.Web.Core", "src/DocumentFlow.Web.Core"]
COPY ["src/DocumentFlow.Application", "src/DocumentFlow.Application"]
COPY ["src/DocumentFlow.Core", "src/DocumentFlow.Core"]
COPY ["src/DocumentFlow.EntityFrameworkCore", "src/DocumentFlow.EntityFrameworkCore"]
WORKDIR "/src/src/DocumentFlow.Web.Host"
RUN dotnet publish -c Release -o /publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0
EXPOSE 80
WORKDIR /app
COPY --from=build /publish .
ENTRYPOINT ["dotnet", "DocumentFlow.Web.Host.dll"]
