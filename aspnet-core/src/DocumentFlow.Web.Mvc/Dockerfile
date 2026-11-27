FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build

RUN dotnet tool install -g Microsoft.Web.LibraryManager.Cli
RUN ln -s ~/.dotnet/tools/libman /usr/local/bin/libman

WORKDIR /src
COPY ["src/DocumentFlow.Web.Mvc/DocumentFlow.Web.Mvc.csproj", "src/DocumentFlow.Web.Mvc/"]
COPY ["src/DocumentFlow.Web.Core/DocumentFlow.Web.Core.csproj", "src/DocumentFlow.Web.Core/"]
COPY ["src/DocumentFlow.Application/DocumentFlow.Application.csproj", "src/DocumentFlow.Application/"]
COPY ["src/DocumentFlow.Core/DocumentFlow.Core.csproj", "src/DocumentFlow.Core/"]
COPY ["src/DocumentFlow.EntityFrameworkCore/DocumentFlow.EntityFrameworkCore.csproj", "src/DocumentFlow.EntityFrameworkCore/"]
WORKDIR "/src/src/DocumentFlow.Web.Mvc"
RUN dotnet restore 

WORKDIR /src
COPY ["src/DocumentFlow.Web.Mvc", "src/DocumentFlow.Web.Mvc"]
COPY ["src/DocumentFlow.Web.Core", "src/DocumentFlow.Web.Core"]
COPY ["src/DocumentFlow.Application", "src/DocumentFlow.Application"]
COPY ["src/DocumentFlow.Core", "src/DocumentFlow.Core"]
COPY ["src/DocumentFlow.EntityFrameworkCore", "src/DocumentFlow.EntityFrameworkCore"]
WORKDIR "/src/src/DocumentFlow.Web.Mvc"
RUN libman restore
RUN dotnet publish -c Release -o /publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0
EXPOSE 80
WORKDIR /app
COPY --from=build /publish .
ENTRYPOINT ["dotnet", "DocumentFlow.Web.Mvc.dll"]
