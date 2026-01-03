'use client'

// React Imports
import { useState } from 'react'

// Next Imports
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'

// MUI Imports
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Checkbox from '@mui/material/Checkbox'
import Button from '@mui/material/Button'
import FormControlLabel from '@mui/material/FormControlLabel'
import Alert from '@mui/material/Alert'

// Third-party Imports
import { signIn } from 'next-auth/react'
import { Controller, useForm } from 'react-hook-form'
import { valibotResolver } from '@hookform/resolvers/valibot'
import { object, minLength, string, email, pipe, nonEmpty } from 'valibot'
import type { SubmitHandler } from 'react-hook-form'
import type { InferInput } from 'valibot'

// Type Imports
import type { Mode } from '@core/types'
import type { Locale } from '@/configs/i18n'

// Component Imports
import Logo from '@components/layout/shared/Logo'

// Config Imports
import themeConfig from '@configs/themeConfig'

// Util Imports
import { getLocalizedUrl } from '@/utils/i18n'

type ErrorType = {
  message: string[]
}

type FormData = InferInput<typeof schema>

const schema = object({
  email: pipe(string(), minLength(1, 'This field is required'), email('Please enter a valid email address')),
  password: pipe(
    string(),
    nonEmpty('This field is required'),
    minLength(5, 'Password must be at least 5 characters long')
  )
})

const Login = ({ mode }: { mode: Mode }) => {
  // States
  const [isPasswordShown, setIsPasswordShown] = useState(false)
  const [errorState, setErrorState] = useState<ErrorType | null>(null)

  // Hooks
  const router = useRouter()
  const searchParams = useSearchParams()
  const { lang: locale } = useParams()

  const {
    control,
    handleSubmit,
    formState: { errors }
  } = useForm<FormData>({
    resolver: valibotResolver(schema),
    defaultValues: {
      email: 'admin@materialize.com',
      password: 'admin'
    }
  })

  const handleClickShowPassword = () => setIsPasswordShown(show => !show)

  const onSubmit: SubmitHandler<FormData> = async (data: FormData) => {
    try {
      const res = await signIn('credentials', {
        email: data.email,
        password: data.password,
        redirect: false
      })

      if (res && res.ok && res.error === null) {
        const redirectURL = searchParams.get('redirectTo') ?? '/'

        router.replace(getLocalizedUrl(redirectURL, locale as Locale))
      } else if (res?.error) {
        console.error('Sign-in error details:', res.error)
        try {
          if (res.error.startsWith('{') || res.error.startsWith('[')) {
            setErrorState(JSON.parse(res.error))
          } else {
            setErrorState({
              message: [
                res.error === 'CredentialsSignin'
                  ? 'Invalid email or password'
                  : res.error === 'fetch failed'
                    ? 'Unable to connect to authentication server'
                    : res.error || 'Login failed'
              ]
            })
          }
        } catch (parseError) {
          console.error('Error parsing sign-in error:', parseError)
          setErrorState({
            message: [
              res.error === 'CredentialsSignin'
                ? 'Invalid email or password'
                : res.error === 'fetch failed'
                  ? 'Unable to connect to authentication server'
                  : res.error || 'Login failed'
            ]
          })
        }
      }
    } catch (error) {
      console.error('Unexpected error during sign-in:', error)
      setErrorState({ message: ['Unexpected error occurred'] })
    }
  }

  return (
    <div className='relative flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0b3a5c] via-[#0f4f7d] to-[#1389b9] p-4'>
      {/* Carte de login */}
      <div className='relative z-10 flex w-full max-w-[420px] flex-col gap-6 rounded-3xl bg-white/95 p-8 shadow-2xl'>
        {/* Logo + titre */}
        <div className='flex flex-col items-center gap-3 text-center'>
          <Logo />
          <Typography variant='h5' className='font-bold text-slate-900'>
            {`Bienvenue sur ${themeConfig.templateName}`}
          </Typography>
          <Typography variant='body2' className='text-slate-500'>
            Authentification pour l&apos;application de suivi des maintenances YHLO.
          </Typography>
        </div>

        <Alert icon={false} className='bg-[#e3f2fd] border border-[#90caf9] rounded-2xl'>
          <Typography variant='body2' color='primary.main'>
            Admin: <span className='font-medium'>admin@materialize.com</span> / Pass:{' '}
            <span className='font-medium'>admin</span>
          </Typography>
          <Typography variant='body2' color='primary.main'>
            Labo: <span className='font-medium'>labo@yhlo.com</span> / Pass:{' '}
            <span className='font-medium'>labo</span>
          </Typography>
        </Alert>

        <form
          noValidate
          action={() => {}}
          autoComplete='off'
          onSubmit={handleSubmit(onSubmit)}
          className='flex flex-col gap-5'
        >
          <Controller
            name='email'
            control={control}
            rules={{ required: true }}
            render={({ field }) => (
              <TextField
                {...field}
                fullWidth
                autoFocus
                type='email'
                label='Email professionnel'
                onChange={e => {
                  field.onChange(e.target.value)
                  errorState !== null && setErrorState(null)
                }}
                {...((errors.email || errorState !== null) && {
                  error: true,
                  helperText: errors?.email?.message || errorState?.message[0]
                })}
              />
            )}
          />
          <Controller
            name='password'
            control={control}
            rules={{ required: true }}
            render={({ field }) => (
              <TextField
                {...field}
                fullWidth
                label='Mot de passe'
                id='login-password'
                type={isPasswordShown ? 'text' : 'password'}
                onChange={e => {
                  field.onChange(e.target.value)
                  errorState !== null && setErrorState(null)
                }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position='end'>
                      <IconButton
                        edge='end'
                        onClick={handleClickShowPassword}
                        onMouseDown={e => e.preventDefault()}
                        aria-label='toggle password visibility'
                      >
                        <i className={isPasswordShown ? 'ri-eye-off-line' : 'ri-eye-line'} />
                      </IconButton>
                    </InputAdornment>
                  )
                }}
                {...(errors.password && { error: true, helperText: errors.password.message })}
              />
            )}
          />
          <div className='flex justify-between items-center flex-wrap gap-x-3 gap-y-1'>
            <FormControlLabel control={<Checkbox defaultChecked />} label='Se souvenir de moi' />
            <Typography
              className='text-end'
              color='primary'
              component={Link}
              href={getLocalizedUrl('/forgot-password', locale as Locale)}
            >
              Mot de passe oublié ?
            </Typography>
          </div>
          <Button
            fullWidth
            variant='contained'
            type='submit'
            className='!mt-2 !py-2.5 !text-base !font-semibold shadow-md'
          >
            Se connecter
          </Button>
          <div className='flex justify-center items-center flex-wrap gap-2'>
            <Typography>Nouvel utilisateur ?</Typography>
            <Typography component={Link} href={getLocalizedUrl('/register', locale as Locale)} color='primary'>
              Créer un compte
            </Typography>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Login
