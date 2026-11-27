using DocumentFlow.Configuration.Dto;
using System.Threading.Tasks;

namespace DocumentFlow.Configuration;

public interface IConfigurationAppService
{
    Task ChangeUiTheme(ChangeUiThemeInput input);
}
