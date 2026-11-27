using AutoMapper;

namespace DocumentFlow.Delegations.Dto;

public class DelegationMapProfile : Profile
{
    public DelegationMapProfile()
    {
        CreateMap<Delegation, DelegationDto>()
            .ForMember(d => d.FromUserName, opt => opt.MapFrom(s => s.FromUser != null ? s.FromUser.UserName : null))
            .ForMember(d => d.ToUserName, opt => opt.MapFrom(s => s.ToUser != null ? s.ToUser.UserName : null));
    }
}
