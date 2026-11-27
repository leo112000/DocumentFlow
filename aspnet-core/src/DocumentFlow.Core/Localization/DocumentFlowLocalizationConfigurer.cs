using Abp.Configuration.Startup;
using Abp.Localization.Dictionaries;
using Abp.Localization.Dictionaries.Xml;
using Abp.Reflection.Extensions;

namespace DocumentFlow.Localization;

public static class DocumentFlowLocalizationConfigurer
{
    public static void Configure(ILocalizationConfiguration localizationConfiguration)
    {
        localizationConfiguration.Sources.Add(
            new DictionaryBasedLocalizationSource(DocumentFlowConsts.LocalizationSourceName,
                new XmlEmbeddedFileLocalizationDictionaryProvider(
                    typeof(DocumentFlowLocalizationConfigurer).GetAssembly(),
                    "DocumentFlow.Localization.SourceFiles"
                )
            )
        );
    }
}
