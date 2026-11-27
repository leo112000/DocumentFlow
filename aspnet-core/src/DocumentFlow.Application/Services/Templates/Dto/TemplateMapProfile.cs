using System.Linq;
using AutoMapper;

namespace DocumentFlow.Templates.Dto;

public class TemplateMapProfile : Profile
{
    public TemplateMapProfile()
    {
        CreateMap<DocumentTemplate, DocumentTemplateDto>()
            .ForMember(d => d.CurrentVersionNo,
                opt => opt.MapFrom(s => s.CurrentPublishedVersion != null ? s.CurrentPublishedVersion.VersionNo : (int?)null))
            .ForMember(d => d.DraftVersionId,
                opt => opt.MapFrom(s => s.Versions
                    .Where(v => v.Status == TemplateVersionStatus.Draft)
                    .Select(v => (System.Guid?)v.Id)
                    .FirstOrDefault()))
            .ForMember(d => d.DraftVersionNo,
                opt => opt.MapFrom(s => s.Versions
                    .Where(v => v.Status == TemplateVersionStatus.Draft)
                    .Select(v => (int?)v.VersionNo)
                    .FirstOrDefault()));

        CreateMap<DocumentTemplate, DocumentTemplateDetailDto>()
            .IncludeBase<DocumentTemplate, DocumentTemplateDto>();

        CreateMap<TemplateVersion, TemplateVersionDto>();
    }
}
